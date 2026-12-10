-- 0394: an Assisting Head raises expense claims too.
--
-- The Owner, 10 December 2026: "team head or assisting heads can raise
-- expense claims btw".
--
-- 0392 took away the church's own No on `claims.raise` for a Team Head and
-- left an Assisting Head's, because "team heads" was what had been asked
-- for then. This takes that one away as well, so the catalog's Yes reads
-- for both (0343 started both at Yes). Nothing else about a claim changes:
-- what somebody raising one may claim for, and who checks, approves and
-- pays it, are as they were.
--
-- `permission_changes` logs the cell going, with nobody's name against it,
-- as it did for 0392's.

delete from public.role_permissions
where capability = 'claims.raise' and role_key = 'assistant' and reach = 'none';
select public.migration_done(394, '0394_assisting_heads_raise_expense_claims', '819ee5141893a5a5ab2213169422dffa935c8fd8aa82eb272eb6982b76d41fa0');
