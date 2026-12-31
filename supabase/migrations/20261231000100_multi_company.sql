BEGIN;

-- ==========================================
-- 1. CADASTRO DAS EMPRESAS
-- ==========================================

CREATE TABLE public.companies (
    id INTEGER PRIMARY KEY,

    code TEXT NOT NULL UNIQUE,

    short_name TEXT NOT NULL
);

INSERT INTO public.companies (
    id,
    code,
    short_name
)
VALUES
    (1, 'orlando', 'Orlando'),
    (2, 'drug-store', 'Drug Store');


-- ==========================================
-- 2. CONFIGURAÇÕES POR EMPRESA
-- ==========================================

ALTER TABLE public.settings
DROP CONSTRAINT IF EXISTS settings_id_check;

ALTER TABLE public.settings
ADD CONSTRAINT settings_company_fk
FOREIGN KEY (id)
REFERENCES public.companies(id)
ON DELETE RESTRICT;

INSERT INTO public.settings (
    id,
    company_name
)
VALUES (
    2,
    'Drug Store'
);


-- ==========================================
-- 3. VINCULAR FUNCIONÁRIOS À EMPRESA
-- ==========================================

ALTER TABLE public.employees
ADD COLUMN company_id INTEGER
NOT NULL DEFAULT 1
REFERENCES public.companies(id)
ON DELETE RESTRICT;

ALTER TABLE public.employees
ADD CONSTRAINT unique_employee_company
UNIQUE (id, company_id);


-- ==========================================
-- 4. VINCULAR COMPETÊNCIAS À EMPRESA
-- ==========================================

ALTER TABLE public.competencies
ADD COLUMN company_id INTEGER
NOT NULL DEFAULT 1
REFERENCES public.companies(id)
ON DELETE RESTRICT;

ALTER TABLE public.competencies
DROP CONSTRAINT unique_competency;

ALTER TABLE public.competencies
ADD CONSTRAINT unique_company_competency
UNIQUE (company_id, month, year);

ALTER TABLE public.competencies
ADD CONSTRAINT unique_competency_company
UNIQUE (id, company_id);


-- ==========================================
-- 5. VINCULAR LANÇAMENTOS À EMPRESA
-- ==========================================

ALTER TABLE public.monthly_entries
ADD COLUMN company_id INTEGER
NOT NULL DEFAULT 1;

ALTER TABLE public.monthly_entries
ALTER COLUMN company_id DROP DEFAULT;

ALTER TABLE public.monthly_entries
DROP CONSTRAINT IF EXISTS
monthly_entries_competency_id_fkey;

ALTER TABLE public.monthly_entries
DROP CONSTRAINT IF EXISTS
monthly_entries_employee_id_fkey;


-- Competência e lançamento devem
-- pertencer à mesma empresa.

ALTER TABLE public.monthly_entries
ADD CONSTRAINT monthly_entry_competency_company_fk
FOREIGN KEY (
    competency_id,
    company_id
)
REFERENCES public.competencies (
    id,
    company_id
)
ON DELETE CASCADE;


-- Funcionário e lançamento devem
-- pertencer à mesma empresa.

ALTER TABLE public.monthly_entries
ADD CONSTRAINT monthly_entry_employee_company_fk
FOREIGN KEY (
    employee_id,
    company_id
)
REFERENCES public.employees (
    id,
    company_id
)
ON DELETE RESTRICT;


-- ==========================================
-- 6. ÍNDICE PARA CONSULTAS POR EMPRESA
-- ==========================================

CREATE INDEX idx_employees_company_name
ON public.employees (
    company_id,
    name
);


-- ==========================================
-- 7. IDENTIFICAR EMPRESA DO LANÇAMENTO
-- ==========================================

CREATE FUNCTION public.assign_monthly_entry_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_company_id INTEGER;
BEGIN

    SELECT company_id
    INTO v_company_id
    FROM public.competencies
    WHERE id = NEW.competency_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Competência não encontrada.';
    END IF;

    IF NEW.company_id IS NOT NULL
       AND NEW.company_id <> v_company_id
    THEN
        RAISE EXCEPTION
            'O lançamento pertence a outra empresa.';
    END IF;

    NEW.company_id := v_company_id;

    RETURN NEW;

END;
$$;

CREATE TRIGGER monthly_entry_assign_company
BEFORE INSERT ON public.monthly_entries
FOR EACH ROW
EXECUTE FUNCTION public.assign_monthly_entry_company();

REVOKE EXECUTE ON FUNCTION
public.assign_monthly_entry_company()
FROM PUBLIC, anon, authenticated;


-- ==========================================
-- 8. ATUALIZAR A FUNÇÃO DE NOVA COMPETÊNCIA
-- ==========================================

DROP FUNCTION IF EXISTS public.create_competency(
    INTEGER,
    INTEGER,
    UUID
);

CREATE FUNCTION public.create_competency(
    p_month INTEGER,
    p_year INTEGER,
    p_source_id UUID DEFAULT NULL,
    p_company_id INTEGER DEFAULT 1
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_competency_id UUID;
    v_source_month INTEGER;
    v_source_year INTEGER;
    v_source_company INTEGER;

BEGIN

    IF p_month IS NULL
       OR p_month NOT BETWEEN 1 AND 12
    THEN
        RAISE EXCEPTION 'Mês inválido.';
    END IF;

    IF p_year IS NULL
       OR p_year NOT BETWEEN 1900 AND 9999
    THEN
        RAISE EXCEPTION 'Ano inválido.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.companies
        WHERE id = p_company_id
    )
    THEN
        RAISE EXCEPTION 'Empresa não encontrada.';
    END IF;


    -- Validar competência de origem.

    IF p_source_id IS NOT NULL THEN

        SELECT
            month,
            year,
            company_id
        INTO
            v_source_month,
            v_source_year,
            v_source_company
        FROM public.competencies
        WHERE id = p_source_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Competência de origem não encontrada.';
        END IF;

        IF v_source_company <> p_company_id THEN
            RAISE EXCEPTION
                'Não é permitido duplicar competências de outra empresa.';
        END IF;

        IF (v_source_year, v_source_month)
           >= (p_year, p_month)
        THEN
            RAISE EXCEPTION
                'Selecione uma competência anterior.';
        END IF;

    END IF;


    -- Criar competência da empresa selecionada.

    INSERT INTO public.competencies (
        month,
        year,
        company_id
    )
    VALUES (
        p_month,
        p_year,
        p_company_id
    )
    RETURNING id INTO v_competency_id;


    IF p_source_id IS NULL THEN

        -- Gerar a partir do cadastro da empresa.

        INSERT INTO public.monthly_entries (
            competency_id,
            employee_id,
            company_id,
            amount,
            status,
            removed
        )
        SELECT
            v_competency_id,
            id,
            p_company_id,
            default_amount,
            NULL,
            FALSE
        FROM public.employees
        WHERE active = TRUE
        AND receives_vt = TRUE
        AND company_id = p_company_id;

    ELSE

        -- Duplicar mês anterior da mesma empresa.

        INSERT INTO public.monthly_entries (
            competency_id,
            employee_id,
            company_id,
            amount,
            status,
            removed
        )
        SELECT
            v_competency_id,
            employee_id,
            p_company_id,
            amount,
            status,
            FALSE
        FROM public.monthly_entries
        WHERE competency_id = p_source_id
        AND company_id = p_company_id
        AND removed = FALSE;

    END IF;

    RETURN v_competency_id;

END;
$$;

REVOKE ALL ON FUNCTION public.create_competency(
    INTEGER,
    INTEGER,
    UUID,
    INTEGER
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_competency(
    INTEGER,
    INTEGER,
    UUID,
    INTEGER
)
TO authenticated;


-- ==========================================
-- 9. SEGURANÇA DA TABELA DE EMPRESAS
-- ==========================================

ALTER TABLE public.companies
ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES
ON public.companies
FROM PUBLIC, anon, authenticated;

GRANT SELECT
ON public.companies
TO authenticated;

CREATE POLICY companies_authenticated
ON public.companies
FOR SELECT
TO authenticated
USING (
    (SELECT auth.uid()) IS NOT NULL

    AND NOT COALESCE(
        (SELECT (auth.jwt()->>'is_anonymous')::boolean),
        FALSE
    )
);

COMMIT;
