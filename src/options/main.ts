import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';
import { UserTokenStore } from '../stores/UserTokenStore';
import { IgnoreListForm } from './IgnoreListForm';
import { UserTokenForm } from './UserTokenForm';

void new UserTokenForm(document, new UserTokenStore()).show();
void new IgnoreListForm(document, new TeamIgnoreListStore()).show();
