import { useUpdateProvider } from "@/hooks/use-providers";
import { formatPhoneNumber } from "@/lib/utils";
import { Provider, Gender } from "@prisma/client";
import { useState, useEffect } from "react";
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

interface EditProviderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  provider: Provider | null;
}

function EditProviderDialog({ provider, isOpen, onClose }: EditProviderDialogProps) {
  const [editingProvider, setEditingProvider] = useState<Provider | null>(provider);

  const updateProviderMutation = useUpdateProvider();

  // Update local state when provider prop changes
  useEffect(() => {
    setEditingProvider(provider);
  }, [provider]);

  const handlePhoneChange = (value: string) => {
    const formattedPhoneNumber = formatPhoneNumber(value);
    if (editingProvider) {
      setEditingProvider({ ...editingProvider, phone: formattedPhoneNumber });
    }
  };

  const handleSave = () => {
    if (editingProvider) {
      updateProviderMutation.mutate(
        {
          id: editingProvider.id,
          name: editingProvider.name,
          email: editingProvider.email,
          phone: editingProvider.phone,
          businessName: editingProvider.businessName || undefined,
          serviceType: editingProvider.serviceType,
          bio: editingProvider.bio || undefined,
          isActive: editingProvider.isActive,
        },
        { onSuccess: handleClose }
      );
    }
  };

  const handleClose = () => {
    onClose();
    setEditingProvider(null);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Edit Provider</DialogTitle>
          <DialogDescription>Update provider information and status.</DialogDescription>
        </DialogHeader>

        {editingProvider && (
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={editingProvider.name}
                  onChange={(e) => setEditingProvider({ ...editingProvider, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="service-type">Service Type</Label>
                <Input
                  id="service-type"
                  value={editingProvider.serviceType}
                  onChange={(e) =>
                    setEditingProvider({ ...editingProvider, serviceType: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="business-name">Business Name</Label>
              <Input
                id="business-name"
                value={editingProvider.businessName || ""}
                onChange={(e) =>
                  setEditingProvider({ ...editingProvider, businessName: e.target.value })
                }
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={editingProvider.email}
                onChange={(e) => setEditingProvider({ ...editingProvider, email: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={editingProvider.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="(555) 123-4567"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Input
                id="bio"
                value={editingProvider.bio || ""}
                onChange={(e) => setEditingProvider({ ...editingProvider, bio: e.target.value })}
                placeholder="Provider description"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <Select
                  value={editingProvider.gender || ""}
                  onValueChange={(value) =>
                    setEditingProvider({ ...editingProvider, gender: value as Gender })
                  }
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
                <Label htmlFor="status">Status</Label>
                <Select
                  value={editingProvider.isActive ? "active" : "inactive"}
                  onValueChange={(value) =>
                    setEditingProvider({ ...editingProvider, isActive: value === "active" })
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
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-primary hover:bg-primary/90"
            disabled={updateProviderMutation.isPending}
          >
            {updateProviderMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default EditProviderDialog;

