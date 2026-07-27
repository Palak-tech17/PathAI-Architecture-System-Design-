exports.up = async function (knex) {
  await knex.schema.createTable('diagnostic_quizzes', (table) => {
    table.uuid('id').primary();
    table.uuid('syllabus_id').notNullable().references('id').inTable('syllabi').onDelete('CASCADE');
    table.uuid('concept_id').notNullable().references('id').inTable('concepts').onDelete('CASCADE');
    table.text('question').notNullable();
    table.json('options').notNullable(); // array of strings
    table.string('correct_answer', 1000).notNullable();
    table.text('explanation');
    table.string('difficulty', 50).notNullable().defaultTo('intermediate');
    table.timestamps(true, true);
    table.index(['syllabus_id']);
    table.index(['concept_id']);
  });

  await knex.schema.createTable('quiz_attempts', (table) => {
    table.uuid('id').primary();
    table.uuid('quiz_id').notNullable().references('id').inTable('diagnostic_quizzes').onDelete('CASCADE');
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL').nullable();
    table.string('selected_answer', 1000).notNullable();
    table.boolean('is_correct').notNullable();
    table.timestamp('attempted_at').defaultTo(knex.fn.now());
    table.index(['quiz_id']);
    table.index(['user_id']);
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('quiz_attempts');
  await knex.schema.dropTableIfExists('diagnostic_quizzes');
};

