const { sequelize } = require('../models');

const initializeDatabase = async () => {
  try {
    console.log('Connecting to database...');
    
    // Test connection
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
    
    // Sync all models
    console.log('Creating tables...');
    await sequelize.sync({ force: true });
    console.log('Tables created successfully.');
    
    // Create initial data
    await createInitialData();
    
    console.log('Database initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
};

const createInitialData = async () => {
  const { User, Demand } = require('../models');
  
  try {
    // Create sample users
    console.log('Creating sample users...');
    
    const sampleUsers = [
      {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'buyer',
        location: 'Mumbai, MH'
      },
      {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@example.com',
        password: 'password123',
        role: 'seller',
        location: 'Pune, MH'
      },
      {
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        password: 'admin123',
        role: 'admin',
        location: 'Delhi, DL'
      }
    ];
    
    const createdUsers = await User.bulkCreate(sampleUsers);
    console.log(`Created ${createdUsers.length} sample users.`);
    
    // Create sample demands
    console.log('Creating sample demands...');
    
    const sampleDemands = [
      {
        title: 'iPhone 14 Pro Max 256GB',
        description: 'Looking for a brand new iPhone 14 Pro Max with 256GB storage in Deep Purple color. Must be sealed box with bill and warranty.',
        category: 'Electronics',
        expectedPrice: 85000,
        location: 'Mumbai, MH',
        city: 'Mumbai',
        state: 'MH',
        isUrgent: true,
        buyerId: createdUsers[0].id
      },
      {
        title: 'Gaming Laptop with RTX 3060',
        description: 'Need a powerful gaming laptop with RTX 3060 graphics card, 16GB RAM, and at least 512GB SSD. Should be in good condition.',
        category: 'Electronics',
        expectedPrice: 70000,
        location: 'Pune, MH',
        city: 'Pune',
        state: 'MH',
        isUrgent: false,
        buyerId: createdUsers[0].id
      },
      {
        title: 'Used Honda City 2018 Model',
        description: 'Looking for a well-maintained Honda City 2018 model with less than 50,000 km. Should have complete service history.',
        category: 'Vehicles',
        expectedPrice: 800000,
        location: 'Delhi, DL',
        city: 'Delhi',
        state: 'DL',
        isUrgent: false,
        buyerId: createdUsers[0].id
      },
      {
        title: '2BHK Apartment for Rent in Andheri',
        description: 'Need a 2BHK apartment for rent in Andheri area with good connectivity. Budget around 45k per month.',
        category: 'Real Estate',
        expectedPrice: 45000,
        location: 'Mumbai, MH',
        city: 'Mumbai',
        state: 'MH',
        isUrgent: false,
        buyerId: createdUsers[0].id
      },
      {
        title: 'Sony A7III Mirrorless Camera',
        description: 'Looking for Sony A7III camera in excellent condition with kit lens. Should have original box and accessories.',
        category: 'Electronics',
        expectedPrice: 120000,
        location: 'Bangalore, KA',
        city: 'Bangalore',
        state: 'KA',
        isUrgent: true,
        buyerId: createdUsers[0].id
      }
    ];
    
    const createdDemands = await Demand.bulkCreate(sampleDemands);
    console.log(`Created ${createdDemands.length} sample demands.`);
    
    console.log('Sample data created successfully!');
  } catch (error) {
    console.error('Error creating sample data:', error);
  }
};

// Run the initialization
initializeDatabase();
