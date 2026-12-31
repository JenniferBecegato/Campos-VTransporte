import type { Competency } from '../types/competency'
import type { CompanyId } from '../types/company'

import { listEmployees } from './employeeService'

import {
  listMonthlyEntries,
  getCompanyName
} from './competencyService'

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro'
]

const COLORS = {
  navy: 'FF233B50',
  lightBlue: 'FFDCEAF7',
  white: 'FFFFFFFF',
  black: 'FF000000',
  headerBorder: 'FF87929C',
  titleBorder: 'FF336B87'
}

const FONT_NAME = 'Helvetica Neue'

const CURRENCY_FORMAT = '"R$" #,##0.00'

export async function exportCompetencyExcel(
  competency: Competency,
  companyId: CompanyId
): Promise<void> {

  /*
   * Impedir a exportação de uma competência
   * pertencente a outra empresa.
   */

  if (competency.company_id !== companyId) {
    throw new Error(
      'A competência não pertence à empresa selecionada.'
    )
  }

  /*
   * Consultar os cadastros e as configurações
   * diretamente no Supabase.
   */

  const [
    employees,
    companyName
  ] = await Promise.all([

    listEmployees(companyId),

    getCompanyName(companyId)

  ])

  /*
   * Consultar os lançamentos salvos
   * da competência selecionada.
   */

  const entries = await listMonthlyEntries(
    competency.id,
    companyId
  )

  /*
   * Conferir se os registros pertencem
   * exclusivamente à empresa escolhida.
   */

  if (
    employees.some(
      employee =>
        employee.company_id !== companyId
    )
  ) {
    throw new Error(
      'Foram encontrados funcionários de outra empresa.'
    )
  }

  if (
    entries.some(entry =>
      entry.company_id !== companyId ||
      entry.competency_id !== competency.id
    )
  ) {
    throw new Error(
      'Foram encontrados lançamentos de outra empresa ou competência.'
    )
  }

  /*
   * Relacionar os lançamentos com
   * os nomes dos funcionários.
   */

  const employeeMap = new Map(

    employees.map(employee => [
      employee.id,
      employee
    ])

  )

  /*
   * Exportar somente funcionários
   * que não foram removidos do mês.
   */

  const rows = entries

    .filter(entry => !entry.removed)

    .map(entry => {

      const employee =
        employeeMap.get(entry.employee_id)

      if (!employee) {
        throw new Error(
          'Um funcionário da competência não foi localizado no cadastro.'
        )
      }

      if (
        entry.amount !== null &&
        !Number.isFinite(entry.amount)
      ) {
        throw new Error(
          `Valor inválido no lançamento de ${employee.name}.`
        )
      }

      return {

        name: employee.name,

        amount: entry.amount,

        status: entry.status

      }

    })

    .sort(
      (a, b) =>
        a.name.localeCompare(
          b.name,
          'pt-BR'
        )
    )

  /*
   * Carregar o ExcelJS somente
   * no momento da exportação.
   */

  const { default: ExcelJS } =
    await import('exceljs')

  const workbook =
    new ExcelJS.Workbook()

  workbook.creator =
    'Campos Manipulação'

  workbook.created =
    new Date()

  workbook.modified =
    new Date()

  /*
   * Criar a aba da planilha.
   */

  const worksheet =
    workbook.addWorksheet(
      'Vale-transporte'
    )

  /*
   * Configurações gerais.
   */

  worksheet.properties.defaultRowHeight =
    14.25

  worksheet.views = [
    {
      state: 'frozen',
      xSplit: 0,
      ySplit: 7,
      topLeftCell: 'A8',
      activeCell: 'B8',
      showGridLines: true
    }
  ]

  worksheet.pageSetup = {

    orientation: 'landscape',

    fitToPage: true,

    fitToWidth: 1,

    fitToHeight: 0,

    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.25,
      bottom: 0.25,
      header: 0,
      footer: 0
    }

  }

  /*
   * Larguras das colunas.
   */

  worksheet.getColumn('A').width = 2.875

  worksheet.getColumn('B').width = 62

  worksheet.getColumn('C').width = 23

  worksheet.getColumn('D').width = 18

  /*
   * Linha 2:
   * título principal.
   */

  worksheet.getRow(2).height = 23.1

  const titleCell =
    worksheet.getCell('B2')

  titleCell.value =
    'Relação de vale-transporte dos funcionários'

  titleCell.font = {

    name: FONT_NAME,

    size: 14,

    bold: true,

    color: {
      argb: COLORS.navy
    }

  }

  titleCell.alignment = {

    vertical: 'middle',

    horizontal: 'left'

  }

  const titleBorder = {

    bottom: {
      style: 'thin' as const,
      color: {
        argb: COLORS.titleBorder
      }
    }

  }

  worksheet.getCell('B2').border =
    titleBorder

  worksheet.getCell('C2').border =
    titleBorder

  /*
   * Linha 3:
   * subtítulo.
   */

  const subtitle =
    worksheet.getCell('B3')

  subtitle.value =
    'Vale-transporte'

  subtitle.font = {

    name: FONT_NAME,

    size: 10,

    color: {
      argb: COLORS.navy
    }

  }

  subtitle.alignment = {
    vertical: 'middle'
  }

  /*
   * Linha 5:
   * razão social da empresa.
   */

  const companyCell =
    worksheet.getCell('B5')

  companyCell.value =
    companyName

  companyCell.font = {

    name: FONT_NAME,

    size: 10,

    italic: true,

    color: {
      argb: COLORS.black
    }

  }

  companyCell.alignment = {
    vertical: 'middle'
  }

  /*
   * Linha 6:
   * competência.
   */

  const monthName =
    MONTHS[competency.month - 1]

  const competencyCell =
    worksheet.getCell('B6')

  competencyCell.value =
    `Competência: ${monthName} de ${competency.year}`

  competencyCell.font = {

    name: FONT_NAME,

    size: 10,

    italic: true,

    color: {
      argb: COLORS.black
    }

  }

  competencyCell.alignment = {
    vertical: 'middle'
  }

  /*
   * Linha 7:
   * cabeçalhos das colunas.
   */

  worksheet.getRow(7).height = 14.1

  worksheet.getCell('B7').value =
    'Funcionário'

  worksheet.getCell('C7').value =
    'Valores'

  worksheet.getCell('D7').value =
    'Situação'

  const headerSide = {

    style: 'thin' as const,

    color: {
      argb: COLORS.headerBorder
    }

  }

  for (
    let column = 2;
    column <= 4;
    column++
  ) {

    const cell =
      worksheet.getCell(7, column)

    cell.font = {

      name: FONT_NAME,

      size: 10,

      bold: true,

      color: {
        argb: COLORS.white
      }

    }

    cell.fill = {

      type: 'pattern',

      pattern: 'solid',

      fgColor: {
        argb: COLORS.navy
      }

    }

    cell.alignment = {

      horizontal: 'center',

      vertical: 'middle'

    }

    cell.border = {

      top: headerSide,

      left: headerSide,

      right: headerSide

    }

  }

  /*
   * Bordas dos lançamentos.
   */

  const bodySide = {

    style: 'thin' as const,

    color: {
      argb: COLORS.black
    }

  }

  /*
   * Preencher os funcionários
   * a partir da linha 8.
   */

  rows.forEach((entry, index) => {

    const rowNumber =
      index + 8

    const row =
      worksheet.getRow(rowNumber)

    row.height = 14.1

    /*
     * Coluna B:
     * nome do funcionário.
     */

    const nameCell =
      worksheet.getCell(
        rowNumber,
        2
      )

    nameCell.value =
      entry.name

    /*
     * Coluna C:
     * valor do mês.
     *
     * Valor nulo permanece vazio.
     * Zero permanece um número válido.
     */

    const amountCell =
      worksheet.getCell(
        rowNumber,
        3
      )

    amountCell.value =
      entry.amount === null
        ? null
        : entry.amount

    amountCell.numFmt =
      CURRENCY_FORMAT

    /*
     * Coluna D:
     * situação independente do valor.
     */

    const statusCell =
      worksheet.getCell(
        rowNumber,
        4
      )

    statusCell.value =
      entry.status === null ||
      entry.status.trim() === ''
        ? null
        : entry.status

    statusCell.numFmt =
      'General'

    /*
     * Alternância de cores.
     */

    const backgroundColor =
      index % 2 === 0
        ? COLORS.lightBlue
        : COLORS.white

    /*
     * Aplicar estilo nas três células.
     */

    for (
      let column = 2;
      column <= 4;
      column++
    ) {

      const cell =
        worksheet.getCell(
          rowNumber,
          column
        )

      cell.font = {

        name: FONT_NAME,

        size: 10,

        color: {
          argb: COLORS.navy
        }

      }

      cell.fill = {

        type: 'pattern',

        pattern: 'solid',

        fgColor: {
          argb: backgroundColor
        }

      }

      cell.border = {

        top: bodySide,

        bottom: bodySide,

        left: bodySide,

        right: bodySide

      }

      cell.alignment = {

        vertical: 'middle',

        horizontal:
          column === 2
            ? 'left'
            : column === 3
              ? 'right'
              : 'center'

      }

    }

  })

  /*
   * Definir o nome do arquivo.
   *
   * Orlando mantém o padrão original.
   * Drug Store recebe identificação própria.
   */

  const fileName =
    companyId === 2

      ? `Vale_Transporte_Drug_Store_${monthName}_${competency.year}.xlsx`

      : `Vale_Transporte_${monthName}_${competency.year}.xlsx`

  /*
   * Gerar o arquivo Excel na memória.
   */

  const buffer =
    await workbook.xlsx.writeBuffer()

  /*
   * Converter o conteúdo em um arquivo
   * que possa ser baixado pelo navegador.
   */

  const bytes =
    new Uint8Array(buffer.byteLength)

  bytes.set(
    new Uint8Array(buffer)
  )

  const blob = new Blob(

    [bytes.buffer],

    {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }

  )

  /*
   * Realizar o download.
   */

  const url =
    URL.createObjectURL(blob)

  const link =
    document.createElement('a')

  link.href = url

  link.download = fileName

  document.body.appendChild(link)

  link.click()

  link.remove()

  window.setTimeout(() => {

    URL.revokeObjectURL(url)

  }, 1000)

}