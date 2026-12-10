import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';
import { OrganizationPage } from './OrganizationPage';
import { TeamBadgeAnnotator } from './TeamBadgeAnnotator';
import { TeamDirectoryRequester } from './TeamDirectoryRequester';

const annotator = new TeamBadgeAnnotator(
    new OrganizationPage(document),
    new TeamDirectoryRequester(),
    new TeamIgnoreListStore(),
);

void annotator.annotatePage();
// GitHub replaces the body itself on some navigations, so the watch is on the element that stays.
annotator.watchForChanges(document.documentElement);
