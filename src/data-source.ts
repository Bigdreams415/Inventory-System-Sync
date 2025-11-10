import { DataSource } from "typeorm";
import * as entities from "./entities";
import * as path from "path";

export const AppDataSource = new DataSource({
  type: "sqlite",
  database: path.join(process.cwd(), "database", "cloud-pos.sqlite"),
  synchronize: true,
  logging: true,
  entities: Object.values(entities),
  migrations: [path.join(__dirname, "migration", "*.ts")],
});

export const initializeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
    console.log('✅ Cloud Database initialized successfully');
    
    // Create default pharmacy
    await createDefaultPharmacy();
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  }
};

const createDefaultPharmacy = async (): Promise<void> => {
  const pharmacyRepo = AppDataSource.getRepository(entities.Pharmacy);
  
  const existingPharmacy = await pharmacyRepo.findOne({ 
    where: { id: 'pharmacy_main' } 
  });
  
  if (!existingPharmacy) {
    const defaultPharmacy = pharmacyRepo.create({
      id: 'pharmacy_main',
      name: 'Solomon Medicals & Stores',
      location: 'Primary Location',
      address: 'Primary Address',
      phoneNumber: '',
      email: 'pharmacy@example.com',
      isActive: true
    });
    
    await pharmacyRepo.save(defaultPharmacy);
    console.log('✅ Default pharmacy created in cloud database');
  } else {
    console.log('📝 Default pharmacy already exists in cloud database');
  }
};