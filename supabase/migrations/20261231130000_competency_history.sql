BEGIN;

CREATE OR REPLACE FUNCTION public.list_competency_history(
    p_company_id INTEGER
)

RETURNS TABLE (
    id UUID,
    company_id INTEGER,
    month INTEGER,
    year INTEGER,
    total NUMERIC,
    people_count BIGINT
)

LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = ''

AS $$

    SELECT

        c.id,

        c.company_id,

        c.month,

        c.year,

        COALESCE(
            SUM(me.amount),
            0::NUMERIC
        ) AS total,

        COUNT(me.id) AS people_count

    FROM public.competencies AS c

    LEFT JOIN public.monthly_entries AS me

        ON me.competency_id = c.id

        AND me.company_id = c.company_id

        AND me.removed = FALSE

    WHERE c.company_id = p_company_id

    GROUP BY

        c.id,
        c.company_id,
        c.month,
        c.year

    ORDER BY

        c.year DESC,
        c.month DESC;

$$;

REVOKE ALL

ON FUNCTION public.list_competency_history(INTEGER)

FROM PUBLIC, anon;

GRANT EXECUTE

ON FUNCTION public.list_competency_history(INTEGER)

TO authenticated;

COMMIT;