import { TeamIgnoreListStore } from '../stores/TeamIgnoreListStore';
import { OrganizationPage } from './OrganizationPage';
import { OrganizationRepositoryLister } from './OrganizationRepositoryLister';
import { TeamBadgeAnnotator } from './TeamBadgeAnnotator';
import { TeamDirectoryRequester } from './TeamDirectoryRequester';
import { TeamFilter } from './TeamFilter';

const annotator = new TeamBadgeAnnotator(
    new OrganizationPage(document),
    new TeamDirectoryRequester(),
    new TeamIgnoreListStore(),
    new TeamFilter(document),
    new OrganizationRepositoryLister(),
);

void annotator.annotatePage();
// GitHub replaces the body itself on some navigations, so the watch is on the element that stays.
annotator.watchForChanges(document.documentElement);
