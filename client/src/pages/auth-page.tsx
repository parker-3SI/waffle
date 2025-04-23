import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertUserSchema } from "@shared/schema";
import { Redirect } from "wouter";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();

  if (user) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero section now only shows on desktop */}
      <div className="hidden lg:flex-1 lg:flex bg-black" 
        style={{ background: 'linear-gradient(45deg, #000000, #111111)' }}
      >
        <div className="w-full h-full p-12 flex items-center justify-center">
          <div className="text-white max-w-xl text-center">
            <div className="flex flex-col items-center gap-4 mb-6">
              <img 
                src="/images/round_waffle_logo.png" 
                alt="Waffle Logo" 
                className="w-24 h-24 mb-3 object-contain"
                style={{ filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)" }}
              />
              <img 
                src="/images/waffle_wordmark.png" 
                alt="Weekly Waffle" 
                className="h-12 w-auto"
                style={{ filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)" }}
              />
            </div>
            <p className="text-lg opacity-90">
              Share your weekly life updates with friends through short videos. 
              Join waffle groups to stay connected and see what everyone's been up to!
            </p>
          </div>
        </div>
      </div>

      {/* Mobile-optimized auth section */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {/* Mobile-only welcome text */}
        <div className="lg:hidden text-center mb-8">
          <div className="flex flex-col items-center gap-2 mb-2">
            <img 
              src="/images/round_waffle_logo.png" 
              alt="Waffle Logo" 
              className="w-16 h-16 mb-1 object-contain"
              style={{ filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)" }}
            />
            <img 
              src="/images/waffle_wordmark.png" 
              alt="Weekly Waffle" 
              className="h-8 w-auto"
              style={{ filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)" }}
            />
          </div>
          <p className="text-sm text-muted-foreground">Share your weekly updates with friends</p>
        </div>

        <div className="w-full max-w-sm">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-full border p-1 h-11 items-center">
              <TabsTrigger
                value="login"
                className="rounded-full py-1.5 transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm h-9"
              >
                Login
              </TabsTrigger>
              <TabsTrigger
                value="register"
                className="rounded-full py-1.5 transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm h-9"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-4">
              <LoginForm onSubmit={(data) => loginMutation.mutate(data)} />
            </TabsContent>

            <TabsContent value="register" className="mt-4">
              <RegisterForm onSubmit={(data) => {
                // Remove confirmPassword before submitting to API
                const { confirmPassword, ...registerData } = data;
                registerMutation.mutate(registerData);
              }} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

// Create login schema with validation
const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormData = z.infer<typeof loginSchema>;

function LoginForm({ onSubmit }: { onSubmit: (data: LoginFormData) => void }) {
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Login to your account</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-center mt-6">
              <Button 
                type="submit" 
                className="px-10 font-medium"
                style={{ backgroundColor: '#FFEA00', color: 'black' }}
                disabled={form.formState.isSubmitting}
              >
                Login
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

// Create registration schema with validation
const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormData = z.infer<typeof registerSchema>;

function RegisterForm({ onSubmit }: { onSubmit: (data: RegisterFormData) => void }) {
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create an account</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Username</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-center mt-6">
              <Button 
                type="submit" 
                className="px-10 font-medium"
                style={{ backgroundColor: '#FFEA00', color: 'black' }}
                disabled={form.formState.isSubmitting}
              >
                Register
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}