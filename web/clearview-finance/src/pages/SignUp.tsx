import { SignUp as ClerkSignUp } from "@clerk/react";

const SignUp = () => {
  return (
    <div className="w-full h-screen flex items-center justify-center bg-background">
      <ClerkSignUp />
    </div>
  );
};

export default SignUp;
