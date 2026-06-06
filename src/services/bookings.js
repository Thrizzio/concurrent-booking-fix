const { PrismaClient, Prisma } = require('@prisma/client');

const prisma = new PrismaClient();

async function createBooking({ userId, seatId, showId }) {
  try {
    const booking = await prisma.booking.create({
      data: {
        userId,
        seatId,
        showId
      }
    });

    return {
      success: true,
      booking
    };

  } catch (error) {

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return {
        success: false,
        status: 409,
        message: 'Seat already booked'
      };
    }

    throw error;
  }
}

module.exports = {
  createBooking
};