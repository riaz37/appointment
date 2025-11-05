import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Handle VAPI tool call format
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if this is a VAPI tool call format
    if (body.message?.type === "tool-calls" && body.message?.toolCallList) {
      const toolCalls = body.message.toolCallList;
      const results = [];

      for (const toolCall of toolCalls) {
        const toolCallId = toolCall.id;
        const functionName = toolCall.function?.name;
        
        // Support both old and new function names for backward compatibility
        if (functionName === "get_available_doctors" || functionName === "get_available_providers") {
          const providers = await prisma.provider.findMany({
            where: { isActive: true },
            select: { name: true, businessName: true, serviceType: true },
          });
          const providerList = providers
            .map((p) => `${p.name}${p.businessName ? ` (${p.businessName})` : ""} - ${p.serviceType}`)
            .join(", ");
          
          results.push({
            toolCallId,
            result: `Available service providers: ${providerList}. Which provider would you like to book with?`,
          });
        }
      }

      return NextResponse.json({ results });
    }

    return NextResponse.json(
      { error: "Invalid request format" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Error fetching providers for VAPI:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to fetch available providers",
      },
      { status: 500 }
    );
  }
}

