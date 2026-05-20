const {
  createOrder,
  updateOrder,
  cancelOrder,
  sendOrder,
  listOrders,
  findOrderById,
  listOrdersByUser,
  findUserById,
} = require("../../data/store");
const { HttpError } = require("../../lib/http");

async function listAllOrders() {
  return listOrders();
}

async function findOrder(orderId) {
  return findOrderById(orderId);
}

async function createNewOrder(payload) {
  return createOrder(payload);
}

async function editOrder(orderId, payload) {
  return updateOrder(orderId, payload);
}

async function removeOrder(orderId) {
  return cancelOrder(orderId);
}

async function getOrdersHistoryByUser(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw new HttpError(404, "Usuario no encontrado");
  }

  return listOrdersByUser(userId);
}

async function dispatchOrder(orderId) {
  return sendOrder(orderId);
}

module.exports = {
  listAllOrders,
  findOrder,
  createNewOrder,
  editOrder,
  cancelOrder: removeOrder,
  dispatchOrder,
  listOrdersByUser: getOrdersHistoryByUser,
};
