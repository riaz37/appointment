import { useAvailableProviders } from "@/hooks/use-providers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import Image from "next/image";
import { MapPinIcon, PhoneIcon, StarIcon } from "lucide-react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { ProviderCardsLoading } from "./ProviderCardsLoading";

interface ProviderSelectionStepProps {
  selectedProviderId: string | null;
  onSelectProvider: (providerId: string) => void;
  onContinue: () => void;
}

function ProviderSelectionStep({
  onContinue,
  onSelectProvider,
  selectedProviderId,
}: ProviderSelectionStepProps) {
  const { data: providers = [], isLoading } = useAvailableProviders();

  if (isLoading)
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-semibold">Choose Your Service Provider</h2>
            <ProviderCardsLoading />
      </div>
    );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold">Choose Your Service Provider</h2>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {providers.map((provider) => (
          <Card
            key={provider.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedProviderId === provider.id ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => onSelectProvider(provider.id)}
          >
            <CardHeader className="pb-4">
              <div className="flex items-start gap-4">
                <Image
                  src={provider.imageUrl!}
                  alt={provider.name}
                  width={64}
                  height={64}
                  className="w-16 h-16 rounded-full object-cover"
                />
                <div className="flex-1">
                  <CardTitle className="text-lg">{provider.name}</CardTitle>
                  {provider.businessName && (
                    <CardDescription className="text-sm text-muted-foreground">
                      {provider.businessName}
                    </CardDescription>
                  )}
                  <CardDescription className="text-primary font-medium">
                    {provider.serviceType}
                  </CardDescription>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex items-center gap-1">
                      <StarIcon className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span className="text-sm font-medium">5</span>
                    </div>
                    <span className="text-sm text-muted-foreground">
                      ({provider.appointmentCount} appointments)
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPinIcon className="w-4 h-4" />
                <span>AppointMe</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <PhoneIcon className="w-4 h-4" />
                <span>{provider.phone}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {provider.bio || "Experienced professional providing quality service."}
              </p>
              <Badge variant="secondary">Verified Provider</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedProviderId && (
        <div className="flex justify-end">
          <Button onClick={onContinue}>Continue to Time Selection</Button>
        </div>
      )}
    </div>
  );
}
export default ProviderSelectionStep;

