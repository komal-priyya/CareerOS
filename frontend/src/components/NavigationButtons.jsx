import { useNavigate } from "react-router-dom";

const BackButton = () => {
  const navigate = useNavigate();

  return (
    <div className="navigation-buttons" aria-label="Page navigation">
    <button type="button" onClick={() => navigate(-1)}>
      ← <span>Back</span>
    </button>
    <button type="button" onClick={() => navigate(1)}>
      <span>Forward</span> →
    </button>
</div>

  );
};

export default BackButton;
