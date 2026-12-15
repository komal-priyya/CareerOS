import { Link, useNavigate } from "react-router-dom";
import CreateOpportunityForm from "../components/CreateOpportunityForm";

const CreateOpportunity = () => {
  const navigate = useNavigate();

  return (
    <section className="create-opportunity-page">
      <Link className="opportunity-back-link" to="/opportunities">← Back to opportunities</Link>
      <div className="career-page-heading create-opportunity-heading">
        <div>
          <h1>Create opportunity</h1>
          <p>Add an internship, competition, fellowship, or other opportunity.</p>
        </div>
        <button className="create-opportunity-close" type="button" aria-label="Close create opportunity form" title="Close" onClick={() => navigate("/opportunities")}>
          ×
        </button>
      </div>
      <CreateOpportunityForm onCreated={() => navigate("/opportunities", { state: { created: true } })} />
    </section>
  );
};

export default CreateOpportunity;
