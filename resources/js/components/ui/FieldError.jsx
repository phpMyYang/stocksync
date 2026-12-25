export default function FieldError({ message, className = '' }) {
    if (!message) return null;

    return (
        <p role="alert" className={`text-xs text-rose-600 mt-1 ${className}`.trim()}>
            {message}
        </p>
    );
}
