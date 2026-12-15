import { RestaurantForm } from "../RestaurantForm";
import { createRestaurant } from "../actions";

export default function NewRestaurantPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold">Add restaurant</h1>
      <RestaurantForm action={createRestaurant} withOwner />
    </div>
  );
}
