import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useVerifyEmailQuery } from "@/services/operations/authAPI";
import Spinner from "@/components/common/Spinner";

export const VerifyEmail = () => {
  const { token = "" } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { isSuccess, isError } = useVerifyEmailQuery(token);

  useEffect(() => {
    if (isSuccess) {
      navigate(`/new-password?token=${token}`, { replace: true });
    }
  }, [isSuccess, navigate, token]);

  return (
    <div className="flex flex-col items-center justify-center gap-4">
      {isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[13px] font-medium text-rose-600">
          Invalid or expired verification link. Please request a new one.
        </div>
      ) : (
        <>
          <Spinner />
          <p className="text-sm text-coolGrey-500">Verifying your email…</p>
        </>
      )}
    </div>
  );
};
