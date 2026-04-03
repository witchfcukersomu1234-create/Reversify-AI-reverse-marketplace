const sequelize  = require('../config/database');
const User       = require('./User');
const Demand     = require('./Demand');
const Offer      = require('./Offer');
const Transaction= require('./Transaction');
const Review     = require('./Review');
const Notification = require('./Notification');
const Post       = require('./Post');
const Message    = require('./Message');

// User <-> Demand
User.hasMany(Demand,   { foreignKey: 'buyerId',  as: 'demands' });
Demand.belongsTo(User, { foreignKey: 'buyerId',  as: 'buyer'   });

// User <-> Offer
User.hasMany(Offer,    { foreignKey: 'sellerId', as: 'offers'  });
Offer.belongsTo(User,  { foreignKey: 'sellerId', as: 'seller'  });

// Demand <-> Offer
Demand.hasMany(Offer,  { foreignKey: 'demandId', as: 'offers'  });
Offer.belongsTo(Demand,{ foreignKey: 'demandId', as: 'demand'  });

// User <-> Transaction
User.hasMany(Transaction, { foreignKey: 'buyerId',  as: 'buyerTransactions'  });
User.hasMany(Transaction, { foreignKey: 'sellerId', as: 'sellerTransactions' });
Transaction.belongsTo(User, { foreignKey: 'buyerId',  as: 'buyer'  });
Transaction.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });

// Offer <-> Transaction
Offer.hasOne(Transaction,   { foreignKey: 'offerId', as: 'transaction' });
Transaction.belongsTo(Offer,{ foreignKey: 'offerId', as: 'offer'       });

// User <-> Review
User.hasMany(Review, { foreignKey: 'reviewerId', as: 'givenReviews'    });
User.hasMany(Review, { foreignKey: 'revieweeId', as: 'receivedReviews' });
Review.belongsTo(User,{ foreignKey: 'reviewerId', as: 'reviewer' });
Review.belongsTo(User,{ foreignKey: 'revieweeId', as: 'reviewee' });

// Offer <-> Review
Offer.hasOne(Review,    { foreignKey: 'offerId', as: 'review' });
Review.belongsTo(Offer, { foreignKey: 'offerId', as: 'offer'  });

// User <-> Notification
User.hasMany(Notification,   { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user'          });

// User <-> Post
User.hasMany(Post,   { foreignKey: 'userId', as: 'posts' });
Post.belongsTo(User, { foreignKey: 'userId', as: 'user'  });

// User <-> Message
User.hasMany(Message,   { foreignKey: 'senderId',   as: 'sentMessages'     });
User.hasMany(Message,   { foreignKey: 'receiverId', as: 'receivedMessages' });
Message.belongsTo(User, { foreignKey: 'senderId',   as: 'sender'   });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

// Demand <-> Message
Demand.hasMany(Message,   { foreignKey: 'demandId', as: 'messages' });
Message.belongsTo(Demand, { foreignKey: 'demandId', as: 'demand'   });

// --- Hooks ---
Offer.addHook('afterCreate', async (offer) => {
  await Demand.increment('totalOffers', { where: { id: offer.demandId } });
  const demand = await Demand.findByPk(offer.demandId);
  if (demand && (!demand.bestOfferPrice || offer.price < demand.bestOfferPrice)) {
    await demand.update({ bestOfferPrice: offer.price });
  }
});

Review.addHook('afterCreate', async (review) => {
  const stats = await Review.findOne({
    where: { revieweeId: review.revieweeId },
    attributes: [
      [sequelize.fn('AVG',   sequelize.col('rating')), 'avgRating'],
      [sequelize.fn('COUNT', sequelize.col('id')),     'totalReviews']
    ]
  });
  if (stats) {
    await User.update(
      {
        avgRating:    parseFloat(stats.dataValues.avgRating  || 0).toFixed(2),
        totalReviews: parseInt(  stats.dataValues.totalReviews || 0, 10)
      },
      { where: { id: review.revieweeId } }
    );
  }
});

module.exports = { sequelize, User, Demand, Offer, Transaction, Review, Notification, Post, Message };
