#!/bin/bash
# stdin lines: ID|message|house|reason|house|reason|house|reason
cd "$(dirname "$0")"
perl -MJSON::PP -ne 's/[\r\n]+$//; next unless /\|/; my($id,$m,@r)=split /\|/; unless(-e "req/$id.json"){print "no $id\n";next} my @p; while(@r){my $h=shift @r;my $w=shift @r;push @p,{id=>$h,reason=>$w}} open F,">:raw","ans/$id.tmp";print F JSON::PP->new->encode({message=>$m,picks=>\@p});close F;rename "ans/$id.tmp","ans/$id.json";print "sent $id\n"'
