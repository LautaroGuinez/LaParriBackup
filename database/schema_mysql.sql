-- =================================================================
-- Script de Creación de Base de Datos para MySQL
-- Base de Datos: la_parri_de_leo
-- =================================================================

-- Creación de la base de datos si no existe
-- CREATE DATABASE IF NOT EXISTS la_parri_de_leo;
-- USE la_parri_de_leo;

-- -----------------------------------------------------------------
-- Tabla: Users
-- Almacena la información de los usuarios del sistema.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Users` (
    `id` VARCHAR(36) NOT NULL,
    `firstName` VARCHAR(100) NOT NULL,
    `lastName` VARCHAR(100) NOT NULL,
    `dni` VARCHAR(20) NOT NULL UNIQUE,
    `role` ENUM('Administrador', 'Cajero', 'Cocinero') NOT NULL,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `password` VARCHAR(255) NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: CompanySettings
-- Almacena la configuración general de la empresa.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `CompanySettings` (
    `id` VARCHAR(36) NOT NULL,
    `companyName` VARCHAR(150) NOT NULL,
    `logoUrl` VARCHAR(512),
    `bannerUrl` VARCHAR(512),
    `orderPhoneNumber` VARCHAR(50),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: Categories
-- Almacena las categorías de los elementos del menú.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Categories` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL UNIQUE,
    `imageUrl` VARCHAR(512),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: Products
-- Almacena los productos base que componen los elementos del menú.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Products` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL UNIQUE,
    `isStockable` BOOLEAN NOT NULL DEFAULT FALSE,
    `quantity` INT DEFAULT NULL,
    `imageUrl` VARCHAR(512),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: Sauces
-- Almacena las salsas disponibles.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Sauces` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL UNIQUE,
    `description` TEXT,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: MenuOptions
-- Almacena los elementos del menú que se venden, compuestos de productos.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `MenuOptions` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `price` DECIMAL(10, 2) NOT NULL,
    `imageUrl` VARCHAR(512),
    `dataAiHint` VARCHAR(100),
    `categoryId` VARCHAR(36) NOT NULL,
    `isCustomizable` BOOLEAN NOT NULL DEFAULT FALSE,
    `hasSauces` BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (`id`),
    FOREIGN KEY (`categoryId`) REFERENCES `Categories`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: MenuOption_Products (Tabla de Unión)
-- Relaciona los elementos del menú con sus productos base.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `MenuOption_Products` (
    `menuOptionId` VARCHAR(36) NOT NULL,
    `productId` VARCHAR(36) NOT NULL,
    PRIMARY KEY (`menuOptionId`, `productId`),
    FOREIGN KEY (`menuOptionId`) REFERENCES `MenuOptions`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`productId`) REFERENCES `Products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: Orders
-- Almacena los pedidos de los clientes.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Orders` (
    `id` VARCHAR(36) NOT NULL,
    `orderNumber` VARCHAR(50) NOT NULL,
    `totalAmount` DECIMAL(10, 2) NOT NULL,
    `status` ENUM('en espera', 'confirmado', 'rechazado', 'cocinado', 'finalizado') NOT NULL,
    `createdAt` DATETIME NOT NULL,
    `updatedAt` DATETIME NOT NULL,
    `customerNotes` TEXT,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: OrderItems
-- Almacena los ítems específicos de cada pedido.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `OrderItems` (
    `id` VARCHAR(36) NOT NULL,
    `orderId` VARCHAR(36) NOT NULL,
    `itemId` VARCHAR(36) NOT NULL, -- MenuOption ID
    `itemName` VARCHAR(150) NOT NULL,
    `itemType` VARCHAR(50) NOT NULL DEFAULT 'menuOption',
    `quantity` INT NOT NULL,
    `unitPrice` DECIMAL(10, 2) NOT NULL,
    `totalPrice` DECIMAL(10, 2) NOT NULL,
    `customizationNotes` TEXT,
    PRIMARY KEY (`id`),
    FOREIGN KEY (`orderId`) REFERENCES `Orders`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`itemId`) REFERENCES `MenuOptions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: OrderItem_ConfiguredProducts (Tabla de Unión)
-- Almacena los productos seleccionados para un ítem personalizable.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `OrderItem_ConfiguredProducts` (
    `orderItemId` VARCHAR(36) NOT NULL,
    `productId` VARCHAR(36) NOT NULL,
    PRIMARY KEY (`orderItemId`, `productId`),
    FOREIGN KEY (`orderItemId`) REFERENCES `OrderItems`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`productId`) REFERENCES `Products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: OrderItem_Sauces (Tabla de Unión)
-- Almacena las salsas seleccionadas para un ítem de pedido.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `OrderItem_Sauces` (
    `orderItemId` VARCHAR(36) NOT NULL,
    `sauceId` VARCHAR(36) NOT NULL,
    PRIMARY KEY (`orderItemId`, `sauceId`),
    FOREIGN KEY (`orderItemId`) REFERENCES `OrderItems`(`id`) ON DELETE CASCADE,
    FOREIGN KEY (`sauceId`) REFERENCES `Sauces`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: DailyCashRecords
-- Almacena el registro de caja diario.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `DailyCashRecords` (
    `id` VARCHAR(10) NOT NULL, -- Formato 'YYYY-MM-DD'
    `date` DATETIME NOT NULL,
    `confirmedOrdersTotal` DECIMAL(12, 2) NOT NULL,
    `grandTotal` DECIMAL(12, 2) NOT NULL,
    `status` ENUM('open', 'closed') NOT NULL,
    `openedAt` DATETIME NOT NULL,
    `closedAt` DATETIME,
    `notes` TEXT,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: CajaItems
-- Almacena los conceptos para movimientos manuales de caja.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `CajaItems` (
    `id` VARCHAR(36) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `description` TEXT,
    `operationType` ENUM('add', 'subtract') NOT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: ManualCajaEntries
-- Almacena los movimientos manuales en la caja.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ManualCajaEntries` (
    `id` VARCHAR(36) NOT NULL,
    `dailyCashRecordId` VARCHAR(10) NOT NULL,
    `entityId` VARCHAR(36) NOT NULL,
    `entityType` VARCHAR(50) NOT NULL,
    `entityName` VARCHAR(150) NOT NULL,
    `quantity` INT NOT NULL,
    `unitPrice` DECIMAL(10, 2) NOT NULL,
    `totalPrice` DECIMAL(10, 2) NOT NULL,
    `operationType` ENUM('add', 'subtract') NOT NULL,
    `addedAt` DATETIME NOT NULL,
    PRIMARY KEY (`id`),
    FOREIGN KEY (`dailyCashRecordId`) REFERENCES `DailyCashRecords`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -----------------------------------------------------------------
-- Tabla: ActivityLogs
-- Almacena un registro de todas las acciones importantes en el sistema.
-- -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ActivityLogs` (
    `id` VARCHAR(36) NOT NULL,
    `timestamp` DATETIME NOT NULL,
    `actorRole` ENUM('Administrador', 'Cajero', 'Cocinero', 'Sistema', 'Cliente') NOT NULL,
    `actorName` VARCHAR(100),
    `actionType` VARCHAR(100) NOT NULL,
    `entityType` VARCHAR(100),
    `entityId` VARCHAR(36),
    `description` TEXT NOT NULL,
    `details` JSON,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =================================================================
-- Fin del Script
-- =================================================================
