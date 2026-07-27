exports.up = async function (knex) {
  await knex.schema.createTable('learning_gaps', (table) => {
    table.uuid('id').primary();
    table.uuid('syllabus_id').notNullable().references('id').inTable('syllabi').onDelete('CASCADE');
    table.uuid('concept_id').notNullable().references('id').inTable('concepts').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE').nullable();
    table.string('status', 50).notNullable().defaultTo('gap');
    table.timestamp('detected_at').defaultTo(knex.fn.now());
    table.timestamps(true, true);
    table.index(['syllabus_id', 'user_id']);
  });

  await knex.schema.createTable('roadmap_nodes', (table) => {
    table.uuid('id').primary();
    table.uuid('syllabus_id').notNullable().references('id').inTable('syllabi').onDelete('CASCADE');
    table.uuid('concept_id').notNullable().references('id').inTable('concepts').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE').nullable();
    table.string('status', 50).notNullable().defaultTo('locked');
    table.integer('order_index').notNullable().defaultTo(0);
    table.text('remediation_notes').nullable();
    table.timestamps(true, true);
    table.index(['syllabus_id', 'user_id']);
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('roadmap_nodes');
  await knex.schema.dropTableIfExists('learning_gaps');
};

