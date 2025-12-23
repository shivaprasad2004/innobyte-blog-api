const { Sequelize } = require('sequelize');
require('dotenv').config();

let sequelize;
if (process.env.NODE_ENV === 'test') {
  // Use in-memory SQLite for tests
  sequelize = new Sequelize('sqlite::memory:', {
    logging: false,
  });
} else {
  sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST || 'localhost',
      dialect: 'mysql',
      logging: false,
    }
  );
}

const db = {};

db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.User = require('./user')(sequelize, Sequelize);
db.Post = require('./post')(sequelize, Sequelize);
db.Comment = require('./comment')(sequelize, Sequelize);

// Associations
db.User.hasMany(db.Post, { foreignKey: 'authorId', as: 'posts' });
db.Post.belongsTo(db.User, { foreignKey: 'authorId', as: 'author' });

db.User.hasMany(db.Comment, { foreignKey: 'authorId', as: 'comments' });
db.Comment.belongsTo(db.User, { foreignKey: 'authorId', as: 'author' });

db.Post.hasMany(db.Comment, { foreignKey: 'postId', as: 'comments', onDelete: 'CASCADE' });
db.Comment.belongsTo(db.Post, { foreignKey: 'postId', as: 'post' });

module.exports = db;


