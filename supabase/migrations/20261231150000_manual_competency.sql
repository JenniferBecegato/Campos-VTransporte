BEGIN;

CREATE OR REPLACE FUNCTION public.create_competency(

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

BEGIN

    -- Validar mês

    IF p_month IS NULL
       OR p_month < 1
       OR p_month > 12 THEN

        RAISE EXCEPTION 'Informe um mês válido.';

    END IF;

    -- Validar ano

    IF p_year IS NULL
       OR p_year < 1900
       OR p_year > 9999 THEN

        RAISE EXCEPTION 'Informe um ano válido.';

    END IF;

    -- Validar empresa

    IF NOT EXISTS (

        SELECT 1

        FROM public.companies AS c

        WHERE c.id = p_company_id

    ) THEN

        RAISE EXCEPTION 'Empresa não encontrada.';

    END IF;

    -- Impedir competências duplicadas

    IF EXISTS (

        SELECT 1

        FROM public.competencies AS c

        WHERE c.company_id = p_company_id

        AND c.month = p_month

        AND c.year = p_year

    ) THEN

        RAISE EXCEPTION
            'Esta competência já existe para esta empresa.';

    END IF;

    -- Validar competência de origem

    IF p_source_id IS NOT NULL THEN

        SELECT

            c.month,

            c.year

        INTO

            v_source_month,

            v_source_year

        FROM public.competencies AS c

        WHERE c.id = p_source_id

        AND c.company_id = p_company_id;

        IF NOT FOUND THEN

            RAISE EXCEPTION
                'A competência de origem deve pertencer à mesma empresa.';

        END IF;

        IF (v_source_year, v_source_month)
           >= (p_year, p_month) THEN

            RAISE EXCEPTION
                'Selecione uma competência anterior ao novo mês.';

        END IF;

    END IF;

    -- Criar competência

    INSERT INTO public.competencies (

        company_id,

        month,

        year

    )

    VALUES (

        p_company_id,

        p_month,

        p_year

    )

    RETURNING id

    INTO v_competency_id;

    -- Gerar a partir do cadastro

    IF p_source_id IS NULL THEN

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

            e.id,

            p_company_id,

            e.default_amount,

            NULL,

            TRUE

        FROM public.employees AS e

        WHERE e.company_id = p_company_id

        AND e.active = TRUE

        AND e.receives_vt = TRUE;

    ELSE

        -- Duplicar os lançamentos do mês anterior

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

            me.employee_id,

            p_company_id,

            me.amount,

            me.status,

            TRUE

        FROM public.monthly_entries AS me

        WHERE me.competency_id = p_source_id

        AND me.company_id = p_company_id

        AND me.removed = FALSE;

    END IF;

    RETURN v_competency_id;

END;

$$;

REVOKE ALL

ON FUNCTION public.create_competency(

    INTEGER,

    INTEGER,

    UUID,

    INTEGER

)

FROM PUBLIC, anon;

GRANT EXECUTE

ON FUNCTION public.create_competency(

    INTEGER,

    INTEGER,

    UUID,

    INTEGER

)

TO authenticated;

COMMIT;