import { useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";

const BackButton = () => {

  const navigate = useNavigate();

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <button>
        <ChevronLeft size={24}  onClick={handleBack}/>
    </button>
  );
};

export default BackButton;
