import { supabase } from "./supabase";

/**
 * Tells everyone on a channel to refetch. Call from the server after a write.
 * Channels are public, so messages carry no data.
 */
export async function broadcast(topic: string, event: string) {
  const channel = supabase.channel(topic);
  try {
    await channel.httpSend(event, {}, { timeout: 3000 });
  } catch (error) {
    // The write has already succeeded, so a missed update shouldn't fail it
    console.error(`Failed to broadcast ${event}`, error);
  } finally {
    await supabase.removeChannel(channel);
  }
}
