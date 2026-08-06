// import type { FieldConfig } from "../../../types/FormTypes";

// import Field from "../FormFields/Field";


// type Props = {
//   fields: FieldConfig[];
// };

// const FormRenderer = ({ fields }: Props) => {
//   return (
//     <form>
//       {fields.map((field) => (
//         <Field key={field.name} field={field} />
//       ))}
//     </form>
//   );
// };

// export default FormRenderer;
import type { FieldConfig } from "../types/FormTypes";
import Field from "../formFields/Field";

type Props = {
  fields: FieldConfig[];
};

const FormRenderer = ({ fields }: Props) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      
      <form className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg">
        
        {fields.map((field) => (
          <Field key={field.name} field={field} />
        ))}

      </form>

    </div>
  );
};

export default FormRenderer;

