import EditActivityForm from "./EditActivityForm";

interface Props {
  activity: {
    id: string;
    name?: string | null;
    description?: string | null;
    expected_start_date?: string | null;
    expected_end_date?: string | null;
  };
  onClose: () => void;
}

const UpdateActivityForm: React.FC<Props> = ({ activity, onClose }) => (
  <EditActivityForm activity={activity} onSuccess={onClose} />
);

export default UpdateActivityForm;
