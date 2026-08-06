import type { FieldConfig } from "../types/FormTypes";

type Props = {
  field: FieldConfig;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
};

const Field = ({ field, value, onChange }: Props) => {
  return (
    <div className="w-full flex flex-col gap-2 mb-5">

      <label
        className="text-sm font-semibold text-gray-700"
        htmlFor={field.type === "file" ? `${field.name}-file` : field.name}
      >
        {field.label}
      </label>

      {field.type === "file" ? (

        <label
          className="w-full flex items-center justify-center px-4 py-6 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-pointer hover:bg-gray-100 transition"
          htmlFor={`${field.name}-file`}
        >
          <span>Click to upload file</span>
          <input
            type="file"
            name={field.name}
            id={`${field.name}-file`}
            className="hidden"
          />
        </label>

      ) : field.options ? (

        field.type === "select" ? (

          <select
            name={field.name}
            id={field.name}
            value={value}
            onChange={onChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          >
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

        ) : (

          <div className="flex flex-col gap-2">
            {field.options.map((option) => (
              <label
                key={option.value}
                className="flex items-center gap-2 text-gray-600 text-sm cursor-pointer"
                htmlFor={option.value}
              >
                <input
                  type={field.type}
                  name={field.name}
                  value={option.value}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                  id={option.value}
                />
                {option.label}
              </label>
            ))}
          </div>

        )

      ) : (

        <input
          type={field.type}
          name={field.name}
          id={field.name}
          placeholder={field.placeholder}
          value={value}
          onChange={onChange}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
        />

      )}

    </div>
  );
};

export default Field;