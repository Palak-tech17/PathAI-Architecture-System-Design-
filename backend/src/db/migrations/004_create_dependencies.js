exports.up = function (knex) {
  return knex.schema.createTable('dependencies', (table) => {
    table.uuid('id').primary();
    table.uuid('syllabus_id').notNullable().references('id').inTable('syllabi').onDelete('CASCADE');
    table.uuid('from_concept_id').notNullable().references('id').inTable('concepts').onDelete('CASCADE');
    table.uuid('to_concept_id').notNullable().references('id').inTable('concepts').onDelete('CASCADE');
    table.timestamps(true, true);
    table.index(['syllabus_id']);
    table.index(['from_concept_id']);
    table.index(['to_concept_id']);
    table.unique(['from_concept_id', 'to_concept_id']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('dependencies');
};

