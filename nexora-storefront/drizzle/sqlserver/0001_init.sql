IF OBJECT_ID(N'dbo.users', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[users] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_users] PRIMARY KEY,
    [openId] NVARCHAR(64) NOT NULL CONSTRAINT [UQ_users_openId] UNIQUE,
    [name] NVARCHAR(MAX) NULL,
    [email] NVARCHAR(320) NULL,
    [loginMethod] NVARCHAR(64) NULL,
    [role] NVARCHAR(16) NOT NULL CONSTRAINT [DF_users_role] DEFAULT N'user',
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_users_createdAt] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_users_updatedAt] DEFAULT SYSUTCDATETIME(),
    [lastSignedIn] DATETIME2(3) NOT NULL CONSTRAINT [DF_users_lastSignedIn] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [CK_users_role] CHECK ([role] IN (N'user', N'admin'))
  );
END;
GO

IF OBJECT_ID(N'dbo.categories', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[categories] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_categories] PRIMARY KEY,
    [slug] NVARCHAR(180) NOT NULL CONSTRAINT [UQ_categories_slug] UNIQUE,
    [name] NVARCHAR(120) NOT NULL CONSTRAINT [UQ_categories_name] UNIQUE,
    [isActive] INT NOT NULL CONSTRAINT [DF_categories_isActive] DEFAULT 1,
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_categories_createdAt] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_categories_updatedAt] DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF OBJECT_ID(N'dbo.products', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[products] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_products] PRIMARY KEY,
    [slug] NVARCHAR(180) NOT NULL CONSTRAINT [UQ_products_slug] UNIQUE,
    [name] NVARCHAR(255) NOT NULL,
    [category] NVARCHAR(120) NOT NULL,
    [brand] NVARCHAR(120) NULL,
    [sku] NVARCHAR(120) NULL,
    [description] NVARCHAR(MAX) NOT NULL,
    [price] INT NOT NULL,
    [compareAtPrice] INT NOT NULL,
    [badge] NVARCHAR(80) NULL,
    [stock] INT NOT NULL CONSTRAINT [DF_products_stock] DEFAULT 0,
    [image] NVARCHAR(MAX) NOT NULL,
    [imagesJson] NVARCHAR(MAX) NULL,
    [colorsJson] NVARCHAR(MAX) NULL,
    [variantsJson] NVARCHAR(MAX) NULL,
    [specsJson] NVARCHAR(MAX) NULL,
    [tagsJson] NVARCHAR(MAX) NULL,
    [featured] INT NOT NULL CONSTRAINT [DF_products_featured] DEFAULT 0,
    [bestSeller] INT NOT NULL CONSTRAINT [DF_products_bestSeller] DEFAULT 0,
    [newArrival] INT NOT NULL CONSTRAINT [DF_products_newArrival] DEFAULT 0,
    [isActive] INT NOT NULL CONSTRAINT [DF_products_isActive] DEFAULT 1,
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_products_createdAt] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_products_updatedAt] DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF OBJECT_ID(N'dbo.customerProfiles', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[customerProfiles] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_customerProfiles] PRIMARY KEY,
    [userId] INT NOT NULL,
    [phone] NVARCHAR(32) NULL,
    [addressLine] NVARCHAR(MAX) NULL,
    [district] NVARCHAR(100) NULL,
    [notes] NVARCHAR(MAX) NULL,
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_customerProfiles_createdAt] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_customerProfiles_updatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_customerProfiles_users] FOREIGN KEY ([userId]) REFERENCES [dbo].[users] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_customerProfiles_userId] UNIQUE ([userId])
  );
END;
GO

IF OBJECT_ID(N'dbo.wishlists', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[wishlists] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_wishlists] PRIMARY KEY,
    [userId] INT NOT NULL,
    [productId] INT NOT NULL,
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_wishlists_createdAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_wishlists_users] FOREIGN KEY ([userId]) REFERENCES [dbo].[users] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_wishlists_products] FOREIGN KEY ([productId]) REFERENCES [dbo].[products] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_wishlists_user_product] UNIQUE ([userId], [productId])
  );
END;
GO

IF OBJECT_ID(N'dbo.carts', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[carts] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_carts] PRIMARY KEY,
    [userId] INT NOT NULL,
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_carts_updatedAt] DEFAULT SYSUTCDATETIME(),
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_carts_createdAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_carts_users] FOREIGN KEY ([userId]) REFERENCES [dbo].[users] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_carts_userId] UNIQUE ([userId])
  );
END;
GO

IF OBJECT_ID(N'dbo.cartItems', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[cartItems] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_cartItems] PRIMARY KEY,
    [cartId] INT NOT NULL,
    [productId] INT NOT NULL,
    [color] NVARCHAR(80) NOT NULL CONSTRAINT [DF_cartItems_color] DEFAULT N'',
    [quantity] INT NOT NULL CONSTRAINT [DF_cartItems_quantity] DEFAULT 1,
    [unitPrice] INT NOT NULL,
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_cartItems_updatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_cartItems_carts] FOREIGN KEY ([cartId]) REFERENCES [dbo].[carts] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_cartItems_products] FOREIGN KEY ([productId]) REFERENCES [dbo].[products] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_cartItems_cart_product_color] UNIQUE ([cartId], [productId], [color])
  );
END;
GO

IF OBJECT_ID(N'dbo.orders', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[orders] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_orders] PRIMARY KEY,
    [userId] INT NULL,
    [orderNumber] NVARCHAR(40) NOT NULL CONSTRAINT [UQ_orders_orderNumber] UNIQUE,
    [uploadToken] NVARCHAR(64) NULL,
    [status] NVARCHAR(24) NOT NULL CONSTRAINT [DF_orders_status] DEFAULT N'pending',
    [paymentMethod] NVARCHAR(24) NOT NULL,
    [shippingProvider] NVARCHAR(24) NULL,
    [paymentStatus] NVARCHAR(24) NOT NULL CONSTRAINT [DF_orders_paymentStatus] DEFAULT N'pending',
    [customerName] NVARCHAR(160) NOT NULL,
    [phone] NVARCHAR(32) NOT NULL,
    [email] NVARCHAR(320) NULL,
    [addressLine] NVARCHAR(MAX) NOT NULL,
    [district] NVARCHAR(100) NOT NULL,
    [notes] NVARCHAR(MAX) NULL,
    [subtotal] INT NOT NULL,
    [shipping] INT NOT NULL,
    [total] INT NOT NULL,
    [whatsappSent] INT NOT NULL CONSTRAINT [DF_orders_whatsappSent] DEFAULT 0,
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_orders_createdAt] DEFAULT SYSUTCDATETIME(),
    [updatedAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_orders_updatedAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_orders_users] FOREIGN KEY ([userId]) REFERENCES [dbo].[users] ([id]) ON DELETE SET NULL,
    CONSTRAINT [CK_orders_status] CHECK ([status] IN (N'pending', N'confirmed', N'processing', N'shipped', N'delivered', N'cancelled')),
    CONSTRAINT [CK_orders_paymentMethod] CHECK ([paymentMethod] IN (N'cod', N'bank_transfer', N'card')),
    CONSTRAINT [CK_orders_shippingProvider] CHECK ([shippingProvider] IS NULL OR [shippingProvider] IN (N'sl_post', N'domex')),
    CONSTRAINT [CK_orders_paymentStatus] CHECK ([paymentStatus] IN (N'pending', N'awaiting_review', N'paid', N'rejected'))
  );
END;
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.indexes WHERE [name] = N'UX_orders_uploadToken' AND [object_id] = OBJECT_ID(N'dbo.orders')
)
BEGIN
  CREATE UNIQUE INDEX [UX_orders_uploadToken] ON [dbo].[orders] ([uploadToken]) WHERE [uploadToken] IS NOT NULL;
END;
GO

IF OBJECT_ID(N'dbo.orderItems', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[orderItems] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_orderItems] PRIMARY KEY,
    [orderId] INT NOT NULL,
    [productId] INT NULL,
    [productName] NVARCHAR(255) NOT NULL,
    [color] NVARCHAR(80) NULL,
    [unitPrice] INT NOT NULL,
    [quantity] INT NOT NULL,
    CONSTRAINT [FK_orderItems_orders] FOREIGN KEY ([orderId]) REFERENCES [dbo].[orders] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_orderItems_products] FOREIGN KEY ([productId]) REFERENCES [dbo].[products] ([id]) ON DELETE SET NULL
  );
END;
GO

IF OBJECT_ID(N'dbo.paymentSlips', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[paymentSlips] (
    [id] INT IDENTITY(1, 1) NOT NULL CONSTRAINT [PK_paymentSlips] PRIMARY KEY,
    [orderId] INT NOT NULL,
    [userId] INT NULL,
    [storageKey] NVARCHAR(512) NOT NULL,
    [storageUrl] NVARCHAR(MAX) NOT NULL,
    [originalName] NVARCHAR(255) NULL,
    [mimeType] NVARCHAR(120) NULL,
    [size] INT NULL,
    [status] NVARCHAR(16) NOT NULL CONSTRAINT [DF_paymentSlips_status] DEFAULT N'pending',
    [createdAt] DATETIME2(3) NOT NULL CONSTRAINT [DF_paymentSlips_createdAt] DEFAULT SYSUTCDATETIME(),
    CONSTRAINT [FK_paymentSlips_orders] FOREIGN KEY ([orderId]) REFERENCES [dbo].[orders] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_paymentSlips_users] FOREIGN KEY ([userId]) REFERENCES [dbo].[users] ([id]) ON DELETE SET NULL,
    CONSTRAINT [CK_paymentSlips_status] CHECK ([status] IN (N'pending', N'approved', N'rejected'))
  );
END;
GO
