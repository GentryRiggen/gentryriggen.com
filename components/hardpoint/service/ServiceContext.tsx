"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { CardId } from "@/lib/hardpoint/battle/types";
import type { CardService } from "@/lib/hardpoint/service/tally";
import {
  type ServiceRecords,
  serviceTier,
  servicePoints,
} from "@/lib/hardpoint/service/records";

/**
 * Your cards' service records (0.77.0), from the save: read by the places
 * that show your own cards (the hand, the deck builder). Anywhere without
 * a provider (the guide, the gallery) reads none, so no chevrons.
 */
const ServiceContext = createContext<ServiceRecords>({});

interface ServiceProviderProps {
  service: ServiceRecords;
  children: ReactNode;
}

export function ServiceProvider({ service, children }: ServiceProviderProps) {
  return (
    <ServiceContext.Provider value={service}>
      {children}
    </ServiceContext.Provider>
  );
}

/** A card's record and tier, by id. */
export function useService(): {
  recordOf: (card: CardId) => CardService | undefined;
  tierOf: (card: CardId) => number;
} {
  const service = useContext(ServiceContext);
  return {
    recordOf: (card) => service[card],
    tierOf: (card) => serviceTier(servicePoints(service[card])),
  };
}
