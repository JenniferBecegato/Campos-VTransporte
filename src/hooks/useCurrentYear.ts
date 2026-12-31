import {
  useEffect,
  useState
} from 'react'

function getCurrentYear(): number {

  return Number(

    new Intl.DateTimeFormat(

      'pt-BR',

      {

        year: 'numeric',

        timeZone: 'America/Sao_Paulo'

      }

    ).format(new Date())

  )

}

export function useCurrentYear() {

  const [currentYear, setCurrentYear] =
    useState(getCurrentYear)

  useEffect(() => {

    function updateYear() {

      setCurrentYear(
        getCurrentYear()
      )

    }

    const interval = window.setInterval(

      updateYear,

      60000

    )

    window.addEventListener(

      'focus',

      updateYear

    )

    document.addEventListener(

      'visibilitychange',

      updateYear

    )

    return () => {

      window.clearInterval(interval)

      window.removeEventListener(

        'focus',

        updateYear

      )

      document.removeEventListener(

        'visibilitychange',

        updateYear

      )

    }

  }, [])

  return currentYear

}