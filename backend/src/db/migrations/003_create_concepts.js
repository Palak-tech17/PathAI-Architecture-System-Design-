exports.up = function (knex) {
  return knex.schema.createTable('concepts', (table) => {
    table.uuid('id').primary();
    table.uuid('syllabus_id').notNullable().references('id').inTable('syllabi').onDelete('CASCADE');
    table.string('name', 500).notNullable();
    table.text('description');
    table.string('difficulty_level', 50).notNullable().defaultTo('intermediate');
    table.integer('order_index').defaultTo(0);
    table.timestamps(true, true);
    table.index(['syllabus_id']);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('concepts');
};

