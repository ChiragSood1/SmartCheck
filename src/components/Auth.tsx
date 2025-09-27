import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { auth, db } from '@/integrations/firebase/client';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AuthProps {
  onAuthSuccess: () => void;
}

export const Auth: React.FC<AuthProps> = ({ onAuthSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [roleError, setRoleError] = useState('');
  const { toast } = useToast();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRole) {
      setRoleError('Please select a role');
      return;
    }

    setRoleError('');
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, 'profiles', cred.user.uid), {
        role: selectedRole,
        createdAt: Date.now(),
      });
      toast({
        title: 'Account created',
        description: 'Your account has been created successfully.',
      });
      onAuthSuccess();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRole) {
      setRoleError('Please select a role');
      return;
    }

    setRoleError('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const profileRef = doc(db, 'profiles', cred.user.uid);
      const snap = await getDoc(profileRef);

      let userRole = selectedRole;
      if (!snap.exists()) {
        // Create profile if it doesn't exist yet
        await setDoc(profileRef, { role: selectedRole, createdAt: Date.now() });
      } else {
        userRole = (snap.data() as any).role || selectedRole;
      }

      toast({
        title: 'Welcome back!',
        description: 'You have been successfully signed in.',
      });

      redirectToRoleDashboard(userRole);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const redirectToRoleDashboard = (role: string) => {
    // All roles redirect to the home page, which handles role-based dashboard routing
    onAuthSuccess();
  };

  const quickLogin = async (
    userEmail: string,
    userPassword: string = 'password123',
    role: string
  ) => {
    setSelectedRole(role);
    setRoleError('');
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, userEmail, userPassword);
      const snap = await getDoc(doc(db, 'profiles', cred.user.uid));
      const userRole = (snap.exists() ? (snap.data() as any).role : null) || role;
      redirectToRoleDashboard(userRole);
    } catch (error: any) {
      // If user doesn't exist, create them
      try {
        const cred = await createUserWithEmailAndPassword(auth, userEmail, userPassword);
        await setDoc(doc(db, 'profiles', cred.user.uid), { role, createdAt: Date.now() });
        toast({
          title: 'Demo user created',
          description: 'User created, you can now sign in.',
        });
      } catch (signUpError: any) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: signUpError.message,
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">ERP Portal</CardTitle>
          <CardDescription>Sign in to access your dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    required
                    minLength={6}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign Up
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 space-y-4">
            {/* Role Selection */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Select Role</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {['student', 'teacher', 'admin'].map((role) => (
                  <Button
                    key={role}
                    variant={selectedRole === role ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setSelectedRole(role);
                      setRoleError('');
                    }}
                    disabled={loading}
                    className="capitalize"
                  >
                    {role}
                  </Button>
                ))}
              </div>
              {roleError && <p className="text-sm text-destructive">{roleError}</p>}
            </div>

            {/* Quick Login Demo Buttons */}
            <div className="space-y-2">
              <Label className="text-sm font-medium text-muted-foreground">Quick Demo Login</Label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('chirag.student@mru.edu.in', 'password123', 'student')}
                  disabled={loading}
                >
                  Demo Student
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('esha.teacher@mru.edu.in', 'password123', 'teacher')}
                  disabled={loading}
                >
                  Demo Teacher
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => quickLogin('admin@mru.edu.in', 'password123', 'admin')}
                  disabled={loading}
                >
                  Demo Admin
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
