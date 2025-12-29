

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const path = require('path');
const fs = require('fs').promises;
const functions = require("../public/Utils/functions");
const argDate = require("../config/config");

async function getProductsForOrder(orderId) {
  const orderWithProducts = await prisma.orders.findUnique({
    where: { id: parseInt(orderId) },
    include: {
      orderitems: { 
        include: {
          menuoptions: { 
            include: {
              menuoption_products: { 
                include: {
                  products: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!orderWithProducts) {
    return new Map();
  }

  const productRestockMap = new Map();

  for (const item of orderWithProducts.orderitems) {
    const quantityOfItemOrdered = item.quantity;
    const productsInRecipe = item.menuoptions.menuoption_products;

    for (const recipeLink of productsInRecipe) {
      const quantityInRecipe = recipeLink.quantity || 1;
      const totalToRestock = quantityOfItemOrdered * quantityInRecipe;
      const currentStock = productRestockMap.get(recipeLink.productId) || 0;
      productRestockMap.set(recipeLink.productId, currentStock + totalToRestock);
    }
  }

  return productRestockMap;
}


exports.createMenuOption = async (menuData, file) => {
  // Se espera que 'products' sea un array de objetos, ej: [{ productId: 1, quantity: 12 }]
  let { name, price, isCustomizable, hasSauces, categoryId, products: productsWithQuantity } = menuData;

  // --- VALIDACIONES DE DATOS ---
  price = parseInt(price, 10);
  isCustomizable = functions.parseBoolean(isCustomizable);
  hasSauces = functions.parseBoolean(hasSauces);
  categoryId = parseInt(categoryId, 10);

  let validation;
  validation = functions.validateRequired('name', name);
  if (!validation.valid) return { success: false, message: validation.message };
  validation = functions.validateString('name', name, { minLength: 2, maxLength: 100 });
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateNumber('price', price, { min: 0 });
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateBoolean('isCustomizable', isCustomizable);
  if (!validation.valid) return { success: false, message: validation.message };
  
  validation = functions.validateBoolean('hasSauces', hasSauces);
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateNumber('categoryId', categoryId, { integer: true, min: 1 });
  if (!validation.valid) return { success: false, message: validation.message };

  // Validar el nuevo formato de productos
  if (!Array.isArray(productsWithQuantity) || productsWithQuantity.length === 0) {
    return { success: false, message: 'Se debe proporcionar al menos un producto.' };
  }
  for (const prod of productsWithQuantity) {
    validation = functions.validateNumber('productId', prod.productId, { integer: true, min: 1 });
    if (!validation.valid) return { success: false, message: `ID de producto inválido: ${prod.productId}` };
    validation = functions.validateNumber('quantity', prod.quantity, { integer: true, min: 1 });
    if (!validation.valid) return { success: false, message: `Cantidad inválida para el producto ID ${prod.productId}` };
  }

  const categoryExists = await functions.validateExistence('categories', 'id', categoryId);
  if (!categoryExists) return { success: false, message: 'La categoría no existe' };

  for (const prod of productsWithQuantity) {
    const productExists = await functions.validateExistence('products', 'id', prod.productId);
    if (!productExists) return { success: false, message: `El producto con ID ${prod.productId} no existe` };
  }

  const exists = await functions.validateExistence('menuoptions', 'name', name);
  if (exists) return { success: false, message: 'Ya existe un menú con ese nombre' };

  // --- MANEJO DE ARCHIVO ---
  let finalImageUrl = null;
  if (file) {
    const maxSize = 6 * 1024 * 1024; // 6 MB
    if (file.size > maxSize) {
      return { success: false, message: 'La imagen es demasiado grande' };
    }
    const fileExtension = path.extname(file.originalname);
    const fileName = `${Date.now()}-${name.replace(/\s+/g, '-')}${fileExtension}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'menu');
    const filePath = path.join(uploadDir, fileName);
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(filePath, file.buffer);
    finalImageUrl = `/uploads/menu/${fileName}`;
  }

  // --- CREACIÓN EN BASE DE DATOS ---
  const newMenu = await prisma.menuoptions.create({
    data: {
      name,
      price,
      imageUrl: finalImageUrl,
      isCustomizable,
      hasSauces,
      categoryId,
      createdAt: argDate.getBuenosAiresTime(),
      updatedAt: argDate.getBuenosAiresTime(),
      menuoption_products: {
        create: productsWithQuantity.map(prod => ({
          productId: parseInt(prod.productId, 10),
          quantity: parseInt(prod.quantity, 10),
        }))
      }
    },
    include: {
      menuoption_products: { include: { products: true } }
    }
  });
  
  const responsePayload = { success: true, data: newMenu };
  return responsePayload;
};

exports.getAllMenuOptions = async () => {
    const menus = await prisma.menuoptions.findMany({
        include: {
            menuoption_products: {
                select: {
                    quantity: true,
                    productId: true,
                    products: true
                }
            }
        }
    });

    const data = menus.map(menu => ({
        id: menu.id,
        name: menu.name,
        price: Number(menu.price),
        imageUrl: menu.imageUrl,
        dataAiHint: menu.dataAiHint,
        isCustomizable: menu.isCustomizable,
        hasSauces: menu.hasSauces,
        categoryId: menu.categoryId,
        menuoption_products: menu.menuoption_products.map(mp => ({
            productId: mp.productId,
            quantity: mp.quantity,
            product: mp.products
        }))
    }));

    return data;
};


exports.getMenuOptionById = async (id) => {
  const parseID = parseInt(id);
  if (isNaN(parseID)) return { success: false, message: 'ID inválido' };

  const exists = await functions.validateExistence('menuoptions', 'id', parseID);
  if (!exists) {
    return { success: false, message: 'El menú no existe' };
  }

  const menu = await prisma.menuoptions.findUnique({
    where: { id: parseID },
    include: {
      menuoption_products: {
        select: {
          quantity: true,
          productId: true,
          products: true
        }
      }
    }
  });

  return { success: true, data: menu };
};

exports.updateMenuOption = async (id, data, file) => {
  const parseID = parseInt(id, 10);
  if (isNaN(parseID)) {
    return { success: false, message: 'ID inválido' };
  }

  const existingMenu = await prisma.menuoptions.findUnique({
    where: { id: parseID },
  });

  if (!existingMenu) {
    return { success: false, message: 'El menú no existe' };
  }

  let { name, price, isCustomizable, hasSauces, categoryId, products: productsWithQuantity } = data;
  const prismaData = {};

  if (name !== undefined) {
    let validation = functions.validateString('name', name, { minLength: 2, maxLength: 100 });
    if (!validation.valid) return { success: false, message: validation.message };
    const otherExists = await prisma.menuoptions.findFirst({ where: { name, id: { not: parseID } } });
    if (otherExists) return { success: false, message: 'Ya existe otro menú con ese nombre' };
    prismaData.name = name;
  }

  if (price !== undefined) {
    price = parseInt(price, 10);
    let validation = functions.validateNumber('price', price, { min: 0 });
    if (!validation.valid) return { success: false, message: validation.message };
    prismaData.price = price;
  }
  
  if (isCustomizable !== undefined) {
    prismaData.isCustomizable = functions.parseBoolean(isCustomizable);
  }
  
  if (hasSauces !== undefined) {
    prismaData.hasSauces = functions.parseBoolean(hasSauces);
  }

  if (categoryId !== undefined) {
    categoryId = parseInt(categoryId, 10);
    let validation = functions.validateNumber('categoryId', categoryId, { integer: true, min: 1 });
    if (!validation.valid) return { success: false, message: validation.message };
    const categoryExists = await functions.validateExistence('categories', 'id', categoryId);
    if (!categoryExists) return { success: false, message: 'La categoría no existe' };
    prismaData.categoryId = categoryId;
  }

  if (file) {
    const validMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validMimeTypes.includes(file.mimetype)) {
      return { success: false, message: 'Tipo de archivo no soportado' };
    }
    const maxSize = 6 * 1024 * 1024;
    if (file.size > maxSize) {
      return { success: false, message: 'La imagen es demasiado grande' };
    }
   
    if (existingMenu.imageUrl) {
      const oldFilePath = path.join(process.cwd(), 'public', existingMenu.imageUrl);
      try {
        await fs.unlink(oldFilePath);
      } catch (err) {
        console.warn(`No se pudo eliminar la imagen antigua o no existía: ${oldFilePath}`, err.message);
      }
    }

    const fileExtension = path.extname(file.originalname);
    const newFileName = `${Date.now()}-${(name || existingMenu.name).replace(/\s+/g, '-')}${fileExtension}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'menu');
    const newFilePath = path.join(uploadDir, newFileName);

    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(newFilePath, file.buffer);

    prismaData.imageUrl = `/uploads/menu/${newFileName}`;
  }

  prismaData.updatedAt = argDate.getBuenosAiresTime();

  const updatedMenu = await prisma.$transaction(async (tx) => {
    const updatedMenuData = await tx.menuoptions.update({
      where: { id: parseID },
      data: prismaData,
    });

    if (productsWithQuantity !== undefined) {
      if (!Array.isArray(productsWithQuantity)) {
        throw new Error('El campo de productos debe ser un arreglo.');
      }
      for (const prod of productsWithQuantity) {
        if (!prod.productId || !prod.quantity || isNaN(parseInt(prod.productId, 10)) || isNaN(parseInt(prod.quantity, 10))) {
          throw new Error('Cada producto debe tener un productId y una quantity válidos.');
        }
      }

      await tx.menuoption_products.deleteMany({ where: { menuOptionId: parseID } });

      if (productsWithQuantity.length > 0) {
        await tx.menuoption_products.createMany({
          data: productsWithQuantity.map(p => ({
            menuOptionId: parseID,
            productId: parseInt(p.productId, 10),
            quantity: parseInt(p.quantity, 10),
          })),
        });
      }
    }
    return updatedMenuData;
  });

  return { success: true, data: updatedMenu };
};

exports.deleteMenuOption = async (id) => {
  const parseID = parseInt(id);
  if (isNaN(parseID)) return { success: false, message: 'ID inválido' };

  const exists = await functions.validateExistence('menuoptions', 'id', parseID);
  if (!exists) {
    return { success: false, message: 'El menú no existe' };
  }

  // La relación en cascada se encarga de borrar en `menuoption_products`
  await prisma.menuoptions.delete({
    where: { id: parseID }
  });

  return { success: true, message: 'Menú eliminado correctamente' };
};

exports.createOrder = async (orderData) => {
  let validation;

  validation = functions.validateRequired('status', orderData.status);
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateString('status', orderData.status, { minLength: 3, maxLength: 50 });
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateRequired('totalAmount', orderData.totalAmount);
  if (!validation.valid) return { success: false, message: validation.message };

  validation = functions.validateNumber('totalAmount', orderData.totalAmount, { min: 0 });
  if (!validation.valid) return { success: false, message: validation.message };

  if (!Array.isArray(orderData.orderItems) || orderData.orderItems.length === 0) {
    return { success: false, message: 'El campo orderItems debe ser un arreglo no vacío' };
  }

  if (orderData.paymentMethod !== undefined) {
    validation = functions.validateString('paymentMethod', orderData.paymentMethod, { minLength: 3, maxLength: 50 });
    if (!validation.valid) return { success: false, message: validation.message };
  }

  if (orderData.deliveryMethod !== undefined) {
    validation = functions.validateString('deliveryMethod', orderData.deliveryMethod, { minLength: 3, maxLength: 50 });
    if (!validation.valid) return { success: false, message: validation.message };
  }

  const productDemand = new Map();
  
  const menuOptionIds = orderData.orderItems.map(item => item.menuOptionId);
  const menuOptionsFromDb = await prisma.menuoptions.findMany({
    where: { id: { in: menuOptionIds } },
    include: {
      menuoption_products: {
        include: {
          products: true
        }
      }
    }
  });
  const menuOptionsMap = new Map(menuOptionsFromDb.map(mo => [mo.id, mo]));

  for (const item of orderData.orderItems) {
    const productIdsToDecrement = (item.configuredProductIds && item.configuredProductIds.length > 0) 
        ? item.configuredProductIds.map(id => parseInt(id, 10)) 
        : menuOptionsMap.get(item.menuOptionId)?.menuoption_products.map(mp => mp.productId) || [];

    if (productIdsToDecrement.length === 0) continue;

    const menuOptionDefinition = menuOptionsMap.get(item.menuOptionId);
    if (!menuOptionDefinition) continue;

    for (const productId of productIdsToDecrement) {
        const menuProductRelation = menuOptionDefinition.menuoption_products.find(mp => mp.productId === productId);
        const productDefinition = menuProductRelation?.products;
        
        if (productDefinition && productDefinition.isStockable) {
            const currentDemand = productDemand.get(productId) || 0;
            const quantityPerMenuOption = menuProductRelation.quantity || 1;
            const demandFromThisItem = item.quantity * quantityPerMenuOption;
            productDemand.set(productId, currentDemand + demandFromThisItem);
        }
    }
  }

  const newOrder = await prisma.$transaction(async (tx) => {
    const lastOrder = await tx.orders.findFirst({
      where: {
        orderNumber: {
          not: '' 
        }
      },
      orderBy: {
        id: 'desc'
      }
    });
    const newOrderNumber = lastOrder ? (parseInt(lastOrder.orderNumber) || 0) + 1 : 1;

    for (const [productId, totalDemand] of productDemand.entries()) {
      const product = await tx.products.findUnique({ where: { id: productId } });
      
      if (product && product.isStockable && product.quantity > 0) {
        const quantityToDecrement = Math.min(product.quantity, totalDemand);
        
        await tx.products.update({
            where: { id: productId },
            data: {
              quantity: {
                decrement: quantityToDecrement
              }
            }
        });
      }
    }

    const prismaOrderData = functions.validateAndMapFields('orders', orderData);
    prismaOrderData.orderNumber = String(newOrderNumber);

    const orderItemsData = [];
    for (const item of orderData.orderItems) {
        let itemValidation;

        itemValidation = functions.validateRequired('menuOptionId', item.menuOptionId);
        if (!itemValidation.valid) throw new Error(itemValidation.message);
        itemValidation = functions.validateNumber('menuOptionId', item.menuOptionId, { integer: true, min: 1 });
        if (!itemValidation.valid) throw new Error(itemValidation.message);
        const menuExists = await functions.validateExistence('menuoptions', 'id', item.menuOptionId);
        if (!menuExists) throw new Error(`El menú con ID ${item.menuOptionId} no existe`);
        
        itemValidation = functions.validateRequired('quantity', item.quantity);
        if (!itemValidation.valid) throw new Error(itemValidation.message);
        itemValidation = functions.validateNumber('quantity', item.quantity, { integer: true, min: 1 });
        if (!itemValidation.valid) throw new Error(itemValidation.message);
        
        itemValidation = functions.validateRequired('price', item.price);
        if (!itemValidation.valid) throw new Error(itemValidation.message);
        itemValidation = functions.validateNumber('price', item.price, { min: 0 });
        if (!itemValidation.valid) throw new Error(itemValidation.message);

        const mappedItem = functions.validateAndMapFields('orderitems', item);
        mappedItem.itemId = item.menuOptionId;
        
        if (item.configuredProductIds && item.configuredProductIds.length > 0) {
           mappedItem.orderitem_configuredproducts = {
              create: item.configuredProductIds.map(prodId => ({ productId: parseInt(prodId, 10) }))
           };
        }

        if (item.sauces && Array.isArray(item.sauces) && item.sauces.length > 0) {
            for (const sauceId of item.sauces) {
                let sauceValidation = functions.validateNumber('sauceId', sauceId, { integer: true, min: 1 });
                if (!sauceValidation.valid) throw new Error(`ID de salsa inválido: ${sauceId}`);
                const sauceExists = await functions.validateExistence('sauces', 'id', sauceId);
                if (!sauceExists) throw new Error(`La salsa con ID ${sauceId} no existe`);
            }
            mappedItem.orderitem_sauces = {
                create: item.sauces.map(sauceId => ({ sauceId }))
            };
        }
        orderItemsData.push(mappedItem);
    }

    const createdOrder = await tx.orders.create({
      data: {
        ...prismaOrderData,
        createdAt: argDate.getBuenosAiresTime(),
        updatedAt: argDate.getBuenosAiresTime(),
        orderitems: {
          create: orderItemsData
        }
      },
      include: {
        orderitems: {
          include: { 
            orderitem_sauces: true,
            orderitem_configuredproducts: true,
          }
        }
      }
    });

    return createdOrder;
  });

  return { success: true, data: newOrder };
};

exports.updateOrderStatus = async (orderId, payload) => {
  const parseID = parseInt(orderId);
  if (isNaN(parseID)) return { success: false, message: 'ID inválido' };

  const { status: newStatus } = payload;

  const exists = await functions.validateExistence('orders', 'id', parseID);
  if (!exists) return { success: false, message: 'Orden no encontrada' };

  const validation = functions.validateString('status', newStatus, { minLength: 3, maxLength: 50 });
  if (!validation.valid) return { success: false, message: validation.message };

  const order = await prisma.orders.findUnique({ where: { id: parseID } });

  await prisma.orders.update({
    where: { id: parseID },
    data: { status: newStatus, updatedAt: argDate.getBuenosAiresTime() },
  });

  if (newStatus.trim().toLowerCase() === 'confirmado') {
    await require('./cashManagementService').assignFinalizedOrderToCash( Number(order.totalAmount));
  }

  if (newStatus.trim().toLowerCase() === 'rechazado') {
    await require("./cashManagementService").subtractFinalizedOrderFromCash(order.totalAmount);
    
    // Aquí es donde llamamos al nuevo flujo
    const productRestockMap = await getProductsForOrder(orderId);
    await exports.restoreIsStockable(productRestockMap);
  }  

  return { success: true, message: 'Estado de la orden actualizado' };
};

exports.restoreIsStockable = async (productIncrementsMap) => {
  // Ahora, 'productIncrementsMap' es el Map que recibimos de getProductsForOrder.
  if (!productIncrementsMap || productIncrementsMap.size === 0) {
    return { success: true, message: 'Nada que reponer.' };
  }

  const updateOperations = Array.from(productIncrementsMap.entries()).map(([productId, count]) => {
    return prisma.products.updateMany({ 
      where: {
        id: parseInt(productId, 10), // Aseguramos que el ID sea un número entero
        isStockable: true,
      },
      data: {
        quantity: {
          increment: count, 
        },
      },
    });
  });

  if (updateOperations.length === 0) {
    return { success: true, message: 'No hay productos inventariables que reponer.' };
  }

  try {
    await prisma.$transaction(updateOperations);
    return { success: true, message: 'Stock repuesto correctamente.' };
  } catch (error) {
    console.error("Error al reponer stock en transacción:", error);
    return { success: false, message: 'Error al reponer el stock.' };
  }
};
    
    







