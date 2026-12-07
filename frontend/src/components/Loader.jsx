// A spinning circle with a short message, shown while something is loading
export default function Loader({ text = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-700 border-t-transparent" />
      <p className="mt-3 text-sm text-gray-700">{text}</p>
    </div>
  );
}