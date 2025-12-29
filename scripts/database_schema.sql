
-- SQL Server Script for Juan's Grill Hub Database

-- Create Categories Table
-- Stores different categories for articles (e.g., Parrilladas, Entradas)
PRINT 'Creating Categories Table...'
CREATE TABLE Categories (
    Id NVARCHAR(36) PRIMARY KEY,
    Name NVARCHAR(255) NOT NULL,
    ImageUrl NVARCHAR(MAX) NULL,
    DataAiHint NVARCHAR(50) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- Create Products Table
-- Stores individual products/ingredients (e.g., Bife de Chorizo, Papas Fritas)
PRINT 'Creating Products Table...'
CREATE TABLE Products (
    Id NVARCHAR(36) PRIMARY KEY,
    Name NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Quantity INT NULL,
    ImageUrl NVARCHAR(MAX) NULL,
    DataAiHint NVARCHAR(50) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- Create Articles Table
-- Stores menu items that can be composed of multiple products
PRINT 'Creating Articles Table...'
CREATE TABLE Articles (
    Id NVARCHAR(36) PRIMARY KEY,
    Name NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    Price DECIMAL(10, 2) NOT NULL,
    ImageUrl NVARCHAR(MAX) NULL,
    DataAiHint NVARCHAR(50) NULL,
    CategoryId NVARCHAR(36) NOT NULL,
    IsCustomizable BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    FOREIGN KEY (CategoryId) REFERENCES Categories(Id) ON DELETE NO ACTION
);
GO

-- Create ArticleProducts Junction Table
-- Maps Articles to their constituent Products (Many-to-Many)
PRINT 'Creating ArticleProducts Table...'
CREATE TABLE ArticleProducts (
    ArticleId NVARCHAR(36) NOT NULL,
    ProductId NVARCHAR(36) NOT NULL,
    PRIMARY KEY (ArticleId, ProductId),
    FOREIGN KEY (ArticleId) REFERENCES Articles(Id) ON DELETE CASCADE,
    FOREIGN KEY (ProductId) REFERENCES Products(Id) ON DELETE CASCADE
);
GO

-- Create Orders Table
-- Stores customer orders
PRINT 'Creating Orders Table...'
CREATE TABLE Orders (
    Id NVARCHAR(36) PRIMARY KEY,
    OrderNumber NVARCHAR(50) NOT NULL UNIQUE,
    TotalAmount DECIMAL(10, 2) NOT NULL,
    Status NVARCHAR(50) NOT NULL CHECK (Status IN ('en espera', 'confirmado', 'rechazado', 'cocinado')),
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    CustomerNotes NVARCHAR(MAX) NULL
);
GO

-- Create OrderItems Table
-- Stores individual items within an order
PRINT 'Creating OrderItems Table...'
CREATE TABLE OrderItems (
    Id NVARCHAR(36) PRIMARY KEY,
    OrderId NVARCHAR(36) NOT NULL,
    ItemId NVARCHAR(36) NOT NULL, -- References Article.Id
    ItemName NVARCHAR(255) NOT NULL,
    ItemType NVARCHAR(50) NOT NULL DEFAULT 'article' CHECK (ItemType = 'article'),
    Quantity INT NOT NULL,
    UnitPrice DECIMAL(10, 2) NOT NULL,
    TotalPrice DECIMAL(10, 2) NOT NULL,
    CustomizationNotes NVARCHAR(MAX) NULL,
    -- configuredProductIds will be handled by a separate junction table
    FOREIGN KEY (OrderId) REFERENCES Orders(Id) ON DELETE CASCADE,
    FOREIGN KEY (ItemId) REFERENCES Articles(Id) ON DELETE NO ACTION -- Or SET NULL if an article can be deleted but orders remain
);
GO

-- Create OrderItemConfiguredProducts Junction Table
-- Maps customized products for a specific order item (Many-to-Many)
PRINT 'Creating OrderItemConfiguredProducts Table...'
CREATE TABLE OrderItemConfiguredProducts (
    OrderItemId NVARCHAR(36) NOT NULL,
    ProductId NVARCHAR(36) NOT NULL,
    PRIMARY KEY (OrderItemId, ProductId),
    FOREIGN KEY (OrderItemId) REFERENCES OrderItems(Id) ON DELETE CASCADE,
    FOREIGN KEY (ProductId) REFERENCES Products(Id) ON DELETE CASCADE
);
GO

-- Create Users Table
-- Stores user accounts for accessing the system
PRINT 'Creating Users Table...'
CREATE TABLE Users (
    Id NVARCHAR(36) PRIMARY KEY,
    FirstName NVARCHAR(100) NOT NULL,
    LastName NVARCHAR(100) NOT NULL,
    Dni NVARCHAR(20) NOT NULL UNIQUE,
    Role NVARCHAR(50) NOT NULL CHECK (Role IN ('Administrador', 'Cajero', 'Cocinero')),
    Username NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(MAX) NOT NULL, -- Store hashed passwords, not plain text
    DataAiHint NVARCHAR(50) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- Create CompanySettings Table
-- Stores general company settings (singleton record)
PRINT 'Creating CompanySettings Table...'
CREATE TABLE CompanySettings (
    Id NVARCHAR(36) PRIMARY KEY CHECK (Id = 'main_settings'), -- Enforce singleton
    CompanyName NVARCHAR(255) NOT NULL,
    LogoUrl NVARCHAR(MAX) NULL,
    OrderPhoneNumber NVARCHAR(50) NULL,
    DataAiHintLogo NVARCHAR(50) NULL,
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO
-- Insert default CompanySettings row
PRINT 'Inserting default CompanySettings...'
INSERT INTO CompanySettings (Id, CompanyName, LogoUrl, OrderPhoneNumber, DataAiHintLogo)
VALUES ('main_settings', 'La parrilla de Juan', 'https://placehold.co/200x100.png?text=Logo', '123-456-7890', 'restaurant logo');
GO


-- Create CajaItems Table
-- Stores types of manual entries for cash register (e.g., service fee, expense)
PRINT 'Creating CajaItems Table...'
CREATE TABLE CajaItems (
    Id NVARCHAR(36) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Description NVARCHAR(250) NULL,
    OperationType NVARCHAR(10) NOT NULL CHECK (OperationType IN ('add', 'subtract')),
    DataAiHint NVARCHAR(50) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
GO

-- Create DailyCashRecords Table
-- Stores daily cash register summaries
PRINT 'Creating DailyCashRecords Table...'
CREATE TABLE DailyCashRecords (
    Id NVARCHAR(36) PRIMARY KEY, -- Typically YYYY-MM-DD date string
    Date DATETIME2 NOT NULL,
    ConfirmedOrdersTotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
    GrandTotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
    Status NVARCHAR(10) NOT NULL DEFAULT 'open' CHECK (Status IN ('open', 'closed')),
    OpenedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    ClosedAt DATETIME2 NULL,
    Notes NVARCHAR(MAX) NULL
);
GO

-- Create ManualCajaEntries Table
-- Stores manual cash register entries (related to DailyCashRecords)
PRINT 'Creating ManualCajaEntries Table...'
CREATE TABLE ManualCajaEntries (
    Id NVARCHAR(36) PRIMARY KEY,
    DailyCashRecordId NVARCHAR(36) NOT NULL,
    EntityId NVARCHAR(36) NOT NULL, -- References Product.Id or CajaItem.Id
    EntityType NVARCHAR(50) NOT NULL CHECK (EntityType IN ('product', 'cajaItem')),
    EntityName NVARCHAR(255) NOT NULL,
    Quantity INT NOT NULL,
    UnitPrice DECIMAL(10, 2) NOT NULL,
    TotalPrice DECIMAL(10, 2) NOT NULL,
    OperationType NVARCHAR(10) NOT NULL CHECK (OperationType IN ('add', 'subtract')),
    AddedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    FOREIGN KEY (DailyCashRecordId) REFERENCES DailyCashRecords(Id) ON DELETE CASCADE
);
GO

PRINT 'Database schema creation script finished.'
PRINT 'Consider adding indexes for performance on frequently queried columns (e.g., foreign keys, date columns).'

