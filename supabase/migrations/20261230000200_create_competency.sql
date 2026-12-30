BEGIN;

CREATE FUNCTION public.create_competency(
    p_month INTEGER,
    p_year INTEGER,
    p_source_id UUID DEFAULT NULL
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

    -- Validar o mês e o ano.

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


    -- Validar a competência que será duplicada.

    IF p_source_id IS NOT NULL THEN

        SELECT month, year
        INTO v_source_month, v_source_year
        FROM public.competencies
        WHERE id = p_source_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Competência de origem não encontrada.';
        END IF;

        IF (v_source_year, v_source_month)
            >= (p_year, p_month)
        THEN
            RAISE EXCEPTION
                'Selecione uma competência anterior.';
        END IF;

    END IF;


    -- Criar a nova competência.

    INSERT INTO public.competencies (
        month,
        year
    )
    VALUES (
        p_month,
        p_year
    )
    RETURNING id INTO v_competency_id;


    IF p_source_id IS NULL THEN

        -- Gerar a partir do cadastro.

        INSERT INTO public.monthly_entries (
            competency_id,
            employee_id,
            amount,
            status,
            removed
        )
        SELECT
            v_competency_id,
            id,
            default_amount,
            NULL,
            FALSE
        FROM public.employees
        WHERE active = TRUE
        AND receives_vt = TRUE;

    ELSE

        -- Duplicar os lançamentos do mês anterior.

        INSERT INTO public.monthly_entries (
            competency_id,
            employee_id,
            amount,
            status,
            removed
        )
        SELECT
            v_competency_id,
            employee_id,
            amount,
            status,
            FALSE
        FROM public.monthly_entries
        WHERE competency_id = p_source_id
        AND removed = FALSE;

    END IF;

    RETURN v_competency_id;

END;
$$;


REVOKE ALL ON FUNCTION public.create_competency(
    INTEGER,
    INTEGER,
    UUID
)
FROM PUBLIC, anon, authenticated;


GRANT EXECUTE ON FUNCTION public.create_competency(
    INTEGER,
    INTEGER,
    UUID
)
TO authenticated;

COMMIT;