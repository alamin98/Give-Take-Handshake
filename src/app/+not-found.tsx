import { router } from 'expo-router';
import { Btn, Result } from '@/components/ui';
export default function NotFound() { return <Result icon="search" tone="off" title="এই পাতাটি নেই" text="লিংকটি হয়তো পুরোনো।" cta={<Btn title="হোমে যান" onPress={() => router.replace('/home')} />} />; }
