export default function FieldError({ message }) {
    if (!message) return null;

    return <p className="text-xs text-rose-600 mt-1">{message}</p>;
}
