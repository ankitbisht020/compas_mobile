import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { Linking } from 'react-native';

import { showAlert } from '@/lib/dialog';
import { errorMessage } from '@/services/api';
import { companyQuery } from '@/services/queries';

/** Organisers sign up by email until the organiser portal opens. Returns the tap handler. */
export function useContactAsOrganiser() {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    try {
      const { brand, supportEmail } = await queryClient.fetchQuery(companyQuery);
      const subject = encodeURIComponent(`List my trips on ${brand}`);
      const body = encodeURIComponent(
        `Hi ${brand} team,\n\nI run group trips and would like to list them on ${brand}.\n\nCompany name:\nBased in:\nTypes of trips:\nPhone:\n`,
      );
      await Linking.openURL(`mailto:${supportEmail}?subject=${subject}&body=${body}`).catch(() =>
        showAlert('List your trips', `Email us at ${supportEmail} and we'll get you set up.`),
      );
    } catch (e) {
      showAlert('List your trips', errorMessage(e));
    }
  }, [queryClient]);
}
