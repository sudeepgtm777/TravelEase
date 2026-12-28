/**
 * Loads or clears the sample data.
 *
 *   npm run seed:import
 *   npm run seed:delete -- --yes    (removes ALL tours, users, reviews and bookings)
 */
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db';
import { BookingModel } from '../src/models/booking.model';
import { ReviewModel, updateTourRatings } from '../src/models/review.model';
import { TourModel, slugFor } from '../src/models/tour.model';
import { UserModel } from '../src/models/user.model';
import bookings from './data/booking.json';
import reviews from './data/reviews.json';
import tours from './data/tours.json';
import users from './data/users.json';

async function importData() {
  // Written directly, without the save hooks and validation: these passwords are
  // already hashed, and "Admin" would not pass the full-name rule.
  await UserModel.collection.insertMany(
    users.map((user) => new UserModel(user).toObject()),
  );
  await TourModel.insertMany(
    tours.map((tour) => ({ ...tour, slug: slugFor(tour.name) })),
  );
  await ReviewModel.insertMany(reviews);
  await BookingModel.insertMany(bookings);

  for (const { _id } of tours) {
    await updateTourRatings(new mongoose.Types.ObjectId(_id));
  }
  console.log('Sample data loaded');
}

async function deleteData() {
  await Promise.all([
    TourModel.deleteMany(),
    UserModel.deleteMany(),
    ReviewModel.deleteMany(),
    BookingModel.deleteMany(),
  ]);
  console.log('All data deleted');
}

async function main() {
  const args = process.argv.slice(2);
  await connectDB();
  const target = `${mongoose.connection.host}/${mongoose.connection.name}`;

  if (args.includes('--import')) {
    console.log(`Loading sample data into ${target}`);
    await importData();
  } else if (args.includes('--delete')) {
    if (!args.includes('--yes')) {
      throw new Error(
        `This deletes everything in ${target}. Run again with "-- --yes" to continue.`,
      );
    }
    await deleteData();
  } else {
    throw new Error('Use --import or --delete');
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
