-- ============================================================================
-- Migración idempotente v7: Soporte de bloques vivos 'modeling-rule' en
-- resource_content_blocks (Protocolos / Manuales / BEP sin texto duplicado)
-- ============================================================================

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  -- Eliminar cualquier constraint CHECK existente sobre la columna type de resource_content_blocks
  FOR constraint_rec IN
    SELECT con.conname
    FROM pg_constraint con
    INNER JOIN pg_class rel ON rel.oid = con.conrelid
    INNER JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE rel.relname = 'resource_content_blocks'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%type%'
  LOOP
    EXECUTE format(
      'ALTER TABLE resource_content_blocks DROP CONSTRAINT IF EXISTS %I',
      constraint_rec.conname
    );
  END LOOP;

  -- Crear constraint actualizado incluyendo todos los tipos soportados + 'modeling-rule'
  ALTER TABLE resource_content_blocks
    ADD CONSTRAINT resource_content_blocks_type_check
    CHECK (type IN ('text', 'image', 'page-break', 'spacer', 'custom-font', 'modeling-rule'));
END $$;

-- Índice parcial opcional para consultar bloques de reglas vivas rápidamente
CREATE INDEX IF NOT EXISTS idx_resource_content_blocks_modeling_rule
  ON resource_content_blocks (resource_id)
  WHERE type = 'modeling-rule';
