import { useCreateProvider } from "@/hooks/use-providers";
import { Gender } from "@prisma/client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Button } from "../ui/button";
import { formatPhoneNumber } from "@/lib/utils";
import { useUser } from "@clerk/nextjs";

interface AddProviderDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

function AddProviderDialog({ isOpen, onClose }: AddProviderDialogProps) {
  const { user } = useUser();
  const [newProvider, setNewProvider] = useState({
    name: "",
    email: "",
    phone: "",
    businessName: "",
    serviceType: "",
    gender: "MALE" as Gender,
    isActive: true,
  });

  const createProviderMutation = useCreateProvider();

  const handlePhoneChange = (value: string) => {
    const formattedPhoneNumber = formatPhoneNumber(value);
    setNewProvider({ ...newProvider, phone: formattedPhoneNumber });
  };

  const handleSave = () => {
    if (!user?.id) {
      alert("User not authenticated");
      return;
    }

    createProviderMutation.mutate(
      {
        clerkId: user.id,
        ...newProvider,
      },
      { onSuccess: handleClose }
    );
  };

  const handleClose = () => {
    onClose();
    setNewProvider({
      name: "",
      email: "",
      phone: "",
      businessName: "",
      serviceType: "",
      gender: "MALE",
      isActive: true,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Provider</DialogTitle>
          <DialogDescription>Add a new service provider to the platform.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="new-name">Name *</Label>
              <Input
                id="new-name"
                value={newProvider.name}
                onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })}
                placeholder="John Smith"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-service-type">Service Type *</Label>
              <Input
                id="new-service-type"
                value={newProvider.serviceType}
                onChange={(e) => setNewProvider({ ...newProvider, serviceType: e.target.value })}
                placeholder="Healthcare, Consulting, etc."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-business-name">Business Name (Optional)</Label>
            <Input
              id="new-business-name"
              value={newProvider.businessName}
              onChange={(e) => setNewProvider({ ...newProvider, businessName: e.target.value })}
              placeholder="Smith Consulting LLC"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-email">Email *</Label>
            <Input
              id="new-email"
              type="email"
              value={newProvider.email}
              onChange={(e) => setNewProvider({ ...newProvider, email: e.target.value })}
              placeholder="provider@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-phone">Phone</Label>
            <Input
              id="new-phone"
              value={newProvider.phone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="(555) 123-4567"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="new-gender">Gender</Label>
              <Select
                value={newProvider.gender || ""}
                onValueChange={(value) => setNewProvider({ ...newProvider, gender: value as Gender })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Male</SelectItem>
                  <SelectItem value="FEMALE">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-status">Status</Label>
              <Select
                value={newProvider.isActive ? "active" : "inactive"}
                onValueChange={(value) =>
                  setNewProvider({ ...newProvider, isActive: value === "active" })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>

          <Button
            onClick={handleSave}
            className="bg-primary hover:bg-primary/90"
            disabled={
              !newProvider.name ||
              !newProvider.email ||
              !newProvider.serviceType ||
              createProviderMutation.isPending
            }
          >
            {createProviderMutation.isPending ? "Adding..." : "Add Provider"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default AddProviderDialog;

