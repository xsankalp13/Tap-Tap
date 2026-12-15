export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Restaurant not found</h1>
        <p className="mt-2 text-sm text-stone-500">This menu isn&apos;t available right now. Please check the QR code or ask the staff.</p>
      </div>
    </div>
  );
}
