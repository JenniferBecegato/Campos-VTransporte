BEGIN;

ALTER TABLE public.competencies
  ADD COLUMN IF NOT EXISTS from_previous_month boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.prepare_competency(
  p_month integer, p_year integer, p_source_id uuid, p_company_id integer
) RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.competencies
    WHERE id = p_source_id AND company_id = p_company_id
      AND (year, month) < (p_year, p_month)
  ) THEN
    RAISE EXCEPTION 'Selecione um mês anterior da mesma empresa.';
  END IF;
  INSERT INTO public.competencies (month, year, company_id, from_previous_month)
  VALUES (p_month, p_year, p_company_id, true) RETURNING id INTO new_id;

  INSERT INTO public.monthly_entries
    (competency_id, employee_id, company_id, amount, status, removed)
  SELECT new_id, employee_id, company_id, amount, status, true
    FROM public.monthly_entries
    WHERE competency_id = p_source_id AND company_id = p_company_id AND NOT removed;
  RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.prepare_competency(integer,integer,uuid,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prepare_competency(integer,integer,uuid,integer) TO authenticated;
COMMIT;
