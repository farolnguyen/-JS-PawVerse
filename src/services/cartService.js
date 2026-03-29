import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { nextSeq } from '../utils/sequence.js';

function effectivePrice(p) {
  return p.giaKhuyenMai != null ? p.giaKhuyenMai : p.giaBan;
}

function thumbnailFromProduct(p) {
  const imgs = p.productImages || [];
  const t = imgs.find((i) => i.isThumbnail) || imgs[0];
  return t?.imageUrl ?? null;
}

async function cartToDTO(cart) {
  const items = [];
  let totalAmount = 0;
  let totalItems = 0;
  for (const it of cart.items || []) {
    const p = await Product.findOne({ idProduct: it.productId }).lean();
    if (!p) continue;
    const price = effectivePrice(p);
    const sub = price * it.soLuong;
    totalAmount += sub;
    totalItems += it.soLuong;
    items.push({
      cartItemId: it.cartItemId,
      productId: p.idProduct,
      productName: p.tenProduct,
      productImage: thumbnailFromProduct(p),
      price,
      quantity: it.soLuong,
      subtotal: sub,
      availableStock: p.soLuongTonKho,
    });
  }
  return {
    cartId: cart.idCart,
    userId: cart.userId,
    items,
    totalAmount,
    totalItems,
  };
}

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    const idCart = await nextSeq('cart');
    cart = await Cart.create({ idCart, userId, items: [] });
  }
  return cart;
}

export async function getCart(userId) {
  const cart = await getOrCreateCart(userId);
  return cartToDTO(cart);
}

export async function addToCart(userId, req) {
  const cart = await getOrCreateCart(userId);
  const product = await Product.findOne({ idProduct: req.productId });
  if (!product) throw new Error('Không tìm thấy sản phẩm');
  if (!product.isEnabled) throw new Error('Sản phẩm không còn bán');
  if (product.soLuongTonKho < req.quantity) throw new Error('Không đủ hàng trong kho');

  const existing = cart.items.find((i) => i.productId === req.productId);
  if (!existing) {
    const distinct = cart.items.length;
    if (distinct >= 30) throw new Error('Giỏ hàng tối đa 30 sản phẩm khác nhau');
    const cartItemId = await nextSeq('cartItem');
    cart.items.push({ cartItemId, productId: req.productId, soLuong: req.quantity });
  } else {
    const newQty = existing.soLuong + req.quantity;
    if (product.soLuongTonKho < newQty) throw new Error('Không đủ hàng trong kho');
    existing.soLuong = newQty;
  }
  await cart.save();
  return cartToDTO(cart);
}

export async function updateCartItem(userId, cartItemId, req) {
  const cart = await getOrCreateCart(userId);
  const line = cart.items.find((i) => i.cartItemId === cartItemId);
  if (!line) throw new Error('Không tìm thấy item trong giỏ hàng');
  const p = await Product.findOne({ idProduct: line.productId });
  if (!p) throw new Error('Sản phẩm không tồn tại');
  if (p.soLuongTonKho < req.quantity) throw new Error('Không đủ hàng trong kho');
  line.soLuong = req.quantity;
  await cart.save();
  return cartToDTO(cart);
}

export async function removeCartItem(userId, cartItemId) {
  const cart = await getOrCreateCart(userId);
  const idx = cart.items.findIndex((i) => i.cartItemId === cartItemId);
  if (idx === -1) throw new Error('Không tìm thấy item trong giỏ hàng');
  cart.items.splice(idx, 1);
  await cart.save();
  return cartToDTO(cart);
}

export async function clearCart(userId) {
  const cart = await getOrCreateCart(userId);
  cart.items = [];
  await cart.save();
}

export async function deleteCartItemsByCart(cart) {
  cart.items = [];
  await cart.save();
}
