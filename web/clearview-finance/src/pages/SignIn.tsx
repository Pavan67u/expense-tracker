import { SignIn as ClerkSignIn } from "@clerk/react";

const SignIn = () => {
  return (
    <div className="w-full h-screen flex items-center justify-center bg-background">
      <ClerkSignIn />
    </div>
  );
};

export default SignIn;
