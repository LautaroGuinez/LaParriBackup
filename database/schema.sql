-- =================================================================
--  SQL Server Script for "La Parri de Leo" Application
-- =================================================================
--  This script creates the necessary tables and relationships
--  for the application's data model. It is designed to be
--  idempotent, so it can be run multiple times without error.
-- =================================================================

-- Create Products Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Products]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Products] (
        [Id] NVARCHAR(36) NOT NULL,
        [Name] NVARCHAR(100) NOT NULL,
        [IsStockable] BIT NOT NULL DEFAULT 0,
        [Quantity] INT NULL,
        [ImageUrl] NVARCHAR(2048) NULL,
        CONSTRAINT [PK_Products] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [Products] created.';
END
GO

-- Create Categories Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Categories]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Categories] (
        [Id] NVARCHAR(36) NOT NULL,
        [Name] NVARCHAR(100) NOT NULL UNIQUE,
        [ImageUrl] NVARCHAR(2048) NULL,
        CONSTRAINT [PK_Categories] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [Categories] created.';
END
GO

-- Create Sauces Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Sauces]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Sauces] (
        [Id] NVARCHAR(36) NOT NULL,
        [Name] NVARCHAR(100) NOT NULL UNIQUE,
        [Description] NVARCHAR(255) NOT NULL,
        CONSTRAINT [PK_Sauces] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [Sauces] created.';
END
GO

-- Create MenuOptions Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[MenuOptions]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[MenuOptions] (
        [Id] NVARCHAR(36) NOT NULL,
        [Name] NVARCHAR(100) NOT NULL,
        [Price] DECIMAL(10, 2) NOT NULL,
        [ImageUrl] NVARCHAR(2048) NULL,
        [DataAiHint] NVARCHAR(100) NULL,
        [CategoryId] NVARCHAR(36) NOT NULL,
        [IsCustomizable] BIT NOT NULL DEFAULT 0,
        [HasSauces] BIT NOT NULL DEFAULT 0,
        CONSTRAINT [PK_MenuOptions] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_MenuOptions_Categories] FOREIGN KEY ([CategoryId]) REFERENCES [dbo].[Categories]([Id]) ON DELETE NO ACTION ON UPDATE NO ACTION
    );
    PRINT 'Table [MenuOptions] created.';
END
GO

-- Create MenuOption_Products Junction Table (Many-to-Many)
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[MenuOption_Products]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[MenuOption_Products] (
        [MenuOptionId] NVARCHAR(36) NOT NULL,
        [ProductId] NVARCHAR(36) NOT NULL,
        CONSTRAINT [PK_MenuOption_Products] PRIMARY KEY CLUSTERED ([MenuOptionId] ASC, [ProductId] ASC),
        CONSTRAINT [FK_MenuOption_Products_MenuOptions] FOREIGN KEY ([MenuOptionId]) REFERENCES [dbo].[MenuOptions]([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_MenuOption_Products_Products] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([Id]) ON DELETE CASCADE
    );
    PRINT 'Table [MenuOption_Products] created.';
END
GO

-- Create Orders Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Orders]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Orders] (
        [Id] NVARCHAR(36) NOT NULL,
        [OrderNumber] NVARCHAR(50) NOT NULL,
        [TotalAmount] DECIMAL(10, 2) NOT NULL,
        [Status] NVARCHAR(50) NOT NULL,
        [CreatedAt] DATETIME2 NOT NULL,
        [UpdatedAt] DATETIME2 NOT NULL,
        [CustomerNotes] NVARCHAR(MAX) NULL,
        CONSTRAINT [PK_Orders] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    CREATE INDEX [IX_Orders_OrderNumber] ON [dbo].[Orders]([OrderNumber]);
    CREATE INDEX [IX_Orders_CreatedAt] ON [dbo].[Orders]([CreatedAt]);
    PRINT 'Table [Orders] created.';
END
GO

-- Create OrderItems Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[OrderItems]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[OrderItems] (
        [Id] NVARCHAR(36) NOT NULL,
        [OrderId] NVARCHAR(36) NOT NULL,
        [ItemId] NVARCHAR(36) NOT NULL,
        [ItemName] NVARCHAR(100) NOT NULL,
        [ItemType] NVARCHAR(50) NOT NULL,
        [Quantity] INT NOT NULL,
        [UnitPrice] DECIMAL(10, 2) NOT NULL,
        [TotalPrice] DECIMAL(10, 2) NOT NULL,
        [CustomizationNotes] NVARCHAR(MAX) NULL,
        CONSTRAINT [PK_OrderItems] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_OrderItems_Orders] FOREIGN KEY ([OrderId]) REFERENCES [dbo].[Orders]([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrderItems_MenuOptions] FOREIGN KEY ([ItemId]) REFERENCES [dbo].[MenuOptions]([Id]) ON DELETE NO ACTION ON UPDATE NO ACTION
    );
    PRINT 'Table [OrderItems] created.';
END
GO

-- Create Users Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[Users]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[Users] (
        [Id] NVARCHAR(36) NOT NULL,
        [FirstName] NVARCHAR(100) NOT NULL,
        [LastName] NVARCHAR(100) NOT NULL,
        [Dni] NVARCHAR(20) NOT NULL,
        [Role] NVARCHAR(50) NOT NULL,
        [Username] NVARCHAR(100) NOT NULL UNIQUE,
        [Password] NVARCHAR(255) NULL, -- Should be a hash
        CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [Users] created.';
END
GO

-- Create CompanySettings Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CompanySettings]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[CompanySettings] (
        [Id] NVARCHAR(36) NOT NULL,
        [CompanyName] NVARCHAR(100) NOT NULL,
        [LogoUrl] NVARCHAR(2048) NULL,
        [BannerUrl] NVARCHAR(2048) NULL,
        [OrderPhoneNumber] NVARCHAR(50) NOT NULL,
        CONSTRAINT [PK_CompanySettings] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [CompanySettings] created.';
END
GO

-- Create CajaItems Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[CajaItems]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[CajaItems] (
        [Id] NVARCHAR(36) NOT NULL,
        [Name] NVARCHAR(100) NOT NULL,
        [Description] NVARCHAR(255) NOT NULL,
        [OperationType] NVARCHAR(10) NOT NULL,
        CONSTRAINT [PK_CajaItems] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [CajaItems] created.';
END
GO

-- Create DailyCashRecords Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[DailyCashRecords]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[DailyCashRecords] (
        [Id] NVARCHAR(10) NOT NULL, -- Format: 'YYYY-MM-DD'
        [Date] DATETIME2 NOT NULL,
        [ConfirmedOrdersTotal] DECIMAL(12, 2) NOT NULL,
        [GrandTotal] DECIMAL(12, 2) NOT NULL,
        [Status] NVARCHAR(10) NOT NULL,
        [OpenedAt] DATETIME2 NOT NULL,
        [ClosedAt] DATETIME2 NULL,
        [Notes] NVARCHAR(MAX) NULL,
        CONSTRAINT [PK_DailyCashRecords] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    PRINT 'Table [DailyCashRecords] created.';
END
GO

-- Create ManualCajaEntries Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ManualCajaEntries]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ManualCajaEntries] (
        [Id] NVARCHAR(36) NOT NULL,
        [DailyCashRecordId] NVARCHAR(10) NOT NULL,
        [EntityId] NVARCHAR(36) NOT NULL,
        [EntityType] NVARCHAR(50) NOT NULL,
        [EntityName] NVARCHAR(100) NOT NULL,
        [Quantity] INT NOT NULL,
        [UnitPrice] DECIMAL(10, 2) NOT NULL,
        [TotalPrice] DECIMAL(10, 2) NOT NULL,
        [OperationType] NVARCHAR(10) NOT NULL,
        [AddedAt] DATETIME2 NOT NULL,
        CONSTRAINT [PK_ManualCajaEntries] PRIMARY KEY CLUSTERED ([Id] ASC),
        CONSTRAINT [FK_ManualCajaEntries_DailyCashRecords] FOREIGN KEY ([DailyCashRecordId]) REFERENCES [dbo].[DailyCashRecords]([Id]) ON DELETE CASCADE
    );
    PRINT 'Table [ManualCajaEntries] created.';
END
GO

-- Create ActivityLogs Table
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[ActivityLogs]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[ActivityLogs] (
        [Id] NVARCHAR(36) NOT NULL,
        [Timestamp] DATETIME2 NOT NULL,
        [ActorRole] NVARCHAR(50) NOT NULL,
        [ActorName] NVARCHAR(100) NULL,
        [ActionType] NVARCHAR(100) NOT NULL,
        [EntityType] NVARCHAR(100) NULL,
        [EntityId] NVARCHAR(100) NULL,
        [Description] NVARCHAR(MAX) NOT NULL,
        [Details] NVARCHAR(MAX) NULL, -- Storing JSON as string
        CONSTRAINT [PK_ActivityLogs] PRIMARY KEY CLUSTERED ([Id] ASC)
    );
    CREATE INDEX [IX_ActivityLogs_Timestamp] ON [dbo].[ActivityLogs]([Timestamp] DESC);
    PRINT 'Table [ActivityLogs] created.';
END
GO

PRINT 'Database script execution finished.';
GO
