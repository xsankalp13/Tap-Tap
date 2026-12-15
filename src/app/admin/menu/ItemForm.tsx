/* eslint-disable @next/next/no-img-element */
import { SubmitButton } from "@/components/SubmitButton";
import type { Category, MenuItem } from "@/lib/types";

export function ItemForm({
  action,
  categories,
  item,
}: {
  action: (fd: FormData) => Promise<void>;
  categories: Category[];
  item?: MenuItem;
}) {
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div>
        <label className="label">Name</label>
        <input name="name" required className="input" defaultValue={item?.name} />
      </div>
      <div>
        <label className="label">Price (₹)</label>
        <input name="price" type="number" step="0.01" min="0" required className="input" defaultValue={item?.price} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Description</label>
        <input name="description" className="input" defaultValue={item?.description ?? ""} />
      </div>
      <div>
        <label className="label">Category</label>
        <select name="category_id" className="input" defaultValue={item?.category_id ?? ""}>
          <option value="">Uncategorised</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="flex items-end pb-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_veg" defaultChecked={item ? item.is_veg : true} /> Vegetarian
        </label>
      </div>
      <div className="sm:col-span-2">
        <label className="label">Photo (JPG / PNG / WebP, max 3 MB)</label>
        {item?.image_url && (
          <div className="mb-2 flex items-center gap-3">
            <img src={item.image_url} alt="" className="h-14 w-14 rounded-lg object-cover" />
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input type="checkbox" name="remove_image" /> Remove photo
            </label>
          </div>
        )}
        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" className="input" />
      </div>
      <div className="sm:col-span-2">
        <SubmitButton>{item ? "Save item" : "Add item"}</SubmitButton>
      </div>
    </form>
  );
}
