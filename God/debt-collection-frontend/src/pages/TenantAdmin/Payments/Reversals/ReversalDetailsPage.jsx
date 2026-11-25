import { useAuth } from "../../../../contexts/AuthContext";
import ReversalDetails from "./ReversalDetails";

const ReversalDetailsPage = () => {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
                Loading user information...
            </div>
        );
    }

    return <ReversalDetails currentUser={user} />;
};

export default ReversalDetailsPage;