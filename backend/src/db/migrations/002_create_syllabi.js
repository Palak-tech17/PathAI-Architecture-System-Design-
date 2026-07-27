exports.up = function (knex) {
  return knex.schema.createTable('syllabi', (table) => {
    table.uuid('id').primary();
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE').nullable();
    table.string('title', 500).notNullable();
    table.string('source_type', 50).notNullable().defaultTo('raw_text');
    table.text('raw_text');
    table.string('file_path', 1000).nullable();
    table.string('status', 50).notNullable().defaultTo('pending');
    table.string('category', 100).nullable();
    table.boolean('is_preset').notNullable().defaultTo(false);
    table.string('preset_key', 50).nullable().unique();
    table.text('parse_error').nullable();
    table.timestamps(true, true);
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('syllabi');
};

