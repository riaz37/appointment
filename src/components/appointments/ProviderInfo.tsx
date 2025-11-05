import { useAvailableProviders } from "@/hooks/use-providers";
import Image from "next/image";

function ProviderInfo({ providerId }: { providerId: string }) {
  const { data: providers = [] } = useAvailableProviders();
  const provider = providers.find((p) => p.id === providerId);

  if (!provider) return null;

  return (
    <div className="flex items-center gap-4">
      <Image
        src={provider.imageUrl!}
        alt={provider.name}
        width={48}
        height={48}
        className="w-12 h-12 rounded-full object-cover"
      />
      <div>
        <h3 className="font-medium">{provider.name}</h3>
        {provider.businessName && (
          <p className="text-xs text-muted-foreground">{provider.businessName}</p>
        )}
        <p className="text-sm text-muted-foreground">{provider.serviceType}</p>
      </div>
    </div>
  );
}

export default ProviderInfo;

